import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/viewer", () => {
  const getCurrentViewer = vi.fn();
  return { getCurrentViewer, getCurrentStudentId: vi.fn(async () => (await getCurrentViewer())?.signedIn ? "11111111-1111-4111-8111-111111111111" : null) };
});
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
  notFound: vi.fn(() => { throw new Error("not-found"); }),
  useRouter: vi.fn(() => ({ replace: vi.fn() })),
}));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { checkDraftReadiness, createProjectDraft, saveProjectDraft } from "../app/actions/project-drafts";
import EditProjectPage from "../app/dashboard/projects/[id]/edit/page";
import { ProjectEditor } from "../components/editor/ProjectEditor";
import { emptyProjectDraft, parseProjectDraft, submissionErrors } from "../lib/validation/project-draft";

const clientMock = vi.mocked(createSupabaseServerClient);
const viewerMock = vi.mocked(getCurrentViewer);
const owner = "11111111-1111-4111-8111-111111111111";
const projectId = "aaaaaaaa-0000-4000-8000-000000000001";
const revisionId = "bbbbbbbb-0000-4000-8000-000000000001";
const categoryId = "cccccccc-0000-4000-8000-000000000001";
const key = "dddddddd-0000-4000-8000-000000000001";
const version1 = "2026-10-22T08:00:00.000000+00:00";
const version2 = "2026-10-22T08:00:01.000000+00:00";

function chain(value: unknown) {
  const q = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn(), update: vi.fn(), maybeSingle: vi.fn(), single: vi.fn(), then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: value, error: null }).then(resolve) };
  for (const method of ["select", "eq", "order", "limit", "update"] as const) q[method].mockReturnValue(q);
  q.maybeSingle.mockResolvedValue({ data: value, error: null });
  q.single.mockResolvedValue({ data: value, error: null });
  return q;
}

function authenticatedClient(from: (table: string) => unknown) {
  return { auth: { getClaims: async () => ({ data: { claims: { sub: owner } }, error: null }) }, from };
}

describe("project draft validation", () => {
  it("accepts a completely empty private draft but rejects invalid present values", () => {
    expect(parseProjectDraft(emptyProjectDraft).errors).toEqual({});
    expect(parseProjectDraft({ ...emptyProjectDraft, title: "x".repeat(121), project_year: "1999", tags: ["one", "two", "three", "four", "five", "six"] }).errors)
      .toMatchObject({ title: expect.any(String), project_year: expect.any(String), tags: expect.any(String) });
  });

  it("requires every Overview and Research field only for submission readiness", () => {
    const errors = submissionErrors(emptyProjectDraft, new Set([categoryId]));
    expect(Object.keys(errors)).toEqual(["title", "category_id", "project_year", "summary", "problem_statement", "objectives", "methodology", "results", "conclusion"]);
    const complete = { ...emptyProjectDraft, title: "Solar phone charger", category_id: categoryId,
      project_year: "2026", summary: "A".repeat(50),
      methodology: "Detailed experimental steps", results: "Measured results and data", conclusion: "Conclusions from the results",
      problem_statement: "Question we tried to answer", objectives: "Objectives for this project" };
    expect(submissionErrors(complete, new Set([categoryId]))).toEqual({});
  });

  it("renders all four steps, field labels, and honest pending screens", () => {
    const props = { projectId, revisionId, updatedAt: version1, initial: emptyProjectDraft,
      categories: [{ id: categoryId, name: "Biology" }] };
    const overview = renderToStaticMarkup(<ProjectEditor {...props} initialStep="overview" />);
    expect(overview).toContain("Title");
    expect(overview).toContain("Completion Year");
    expect(overview).toContain("Save Draft");
    expect(overview).toContain("Research");
    expect(overview).toContain("Media");
    expect(overview).toContain("Review");
    const media = renderToStaticMarkup(<ProjectEditor {...props} initialStep="media" />);
    expect(media).toContain("Project Cover Image");
    expect(media).toContain("Additional Project Images");
    expect(media).not.toContain("Project Report (PDF)");
    expect(renderToStaticMarkup(<ProjectEditor {...props} initialStep="media" pdfUploadsEnabled />)).toContain("Project Report (PDF)");
    expect(renderToStaticMarkup(<ProjectEditor {...props} initialStep="review" />)).toContain("Save and Open Preview");
  });
});

describe("project draft server actions", () => {
  beforeEach(() => { clientMock.mockReset(); viewerMock.mockReset(); });

  it("reuses one project and revision across repeated create requests", async () => {
    let projectExists = false;
    let revisionExists = false;
    const insertProject = vi.fn(async () => { projectExists = true; return { data: { id: projectId }, error: null }; });
    const insertRevision = vi.fn(async () => { revisionExists = true; return { error: null }; });
    const from = vi.fn((table: string) => {
      if (table === "profiles") return chain({ role: "student", account_status: "active" });
      if (table === "projects") return {
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: projectExists ? { id: projectId } : null, error: null }) }) }) }),
        insert: () => ({ select: () => ({ single: insertProject }) }),
      };
      return {
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: revisionExists ? { id: revisionId, status: "draft" } : null, error: null }) }) }) }),
        insert: insertRevision,
      };
    });
    clientMock.mockResolvedValue(authenticatedClient(from) as never);
    expect(await createProjectDraft(key)).toEqual({ ok: true, projectId });
    expect(await createProjectDraft(key)).toEqual({ ok: true, projectId });
    expect(insertProject).toHaveBeenCalledTimes(1);
    expect(insertRevision).toHaveBeenCalledTimes(1);
  });

  it("saves and resumes the same draft with an expected version", async () => {
    const project = chain({ id: projectId });
    let version = version1;
    const revision = chain({ id: revisionId, updated_at: version1 });
    revision.maybeSingle.mockImplementation(async () => ({ data: { id: revisionId, updated_at: version }, error: null }));
    const saved = chain({ updated_at: version2 });
    saved.maybeSingle.mockImplementation(async () => { version = version2; return { data: { updated_at: version2 }, error: null }; });
    const from = vi.fn((table: string) => table === "profiles" ? chain({ role: "student", account_status: "active" })
      : table === "projects" ? project : table === "project_revisions" ? (from.mock.calls.filter(call => call[0] === "project_revisions").length === 1 ? revision : saved) : chain({ id: categoryId }));
    clientMock.mockResolvedValue(authenticatedClient(from) as never);
    const draft = { ...emptyProjectDraft, title: "Working science title", category_id: categoryId, summary: "Text to resume" };
    const result = await saveProjectDraft(projectId, revisionId, version1, draft);
    expect(result).toEqual({ ok: true, updatedAt: version2 });
    expect(saved.update).toHaveBeenCalledWith(expect.objectContaining({ title: draft.title, summary: draft.summary, category_id: categoryId }));
    expect(saved.eq).toHaveBeenCalledWith("status", "draft");
    expect(saved.eq).toHaveBeenCalledWith("updated_at", version1);
    expect(await saveProjectDraft(projectId, revisionId, version1, draft)).toMatchObject({ ok: false, conflict: true });
  });

  it("rejects edits to another student's project before reading or updating its revision", async () => {
    const from = vi.fn((table: string) => table === "profiles" ? chain({ role: "student", account_status: "active" }) : chain(null));
    clientMock.mockResolvedValue(authenticatedClient(from) as never);
    expect(await saveProjectDraft(projectId, revisionId, version1, emptyProjectDraft)).toMatchObject({ ok: false, message: "Draft unavailable." });
    expect(from.mock.calls.map(call => call[0])).toEqual(["profiles", "projects"]);
    const projectQuery = from.mock.results[1].value as ReturnType<typeof chain>;
    expect(projectQuery.eq).toHaveBeenCalledWith("owner_id", owner);
  });

  it("rejects a submitted revision and foreign edit URLs", async () => {
    const from = vi.fn((table: string) => table === "profiles" ? chain({ role: "student", account_status: "active" })
      : table === "projects" ? chain({ id: projectId }) : chain(null));
    clientMock.mockResolvedValue(authenticatedClient(from) as never);
    expect(await saveProjectDraft(projectId, revisionId, version1, emptyProjectDraft)).toMatchObject({ ok: false, message: "This version can no longer be edited." });
    viewerMock.mockResolvedValue({ signedIn: true });
    clientMock.mockResolvedValue(authenticatedClient(table => table === "projects" ? chain(null) : chain({})) as never);
    await expect(EditProjectPage({ params: Promise.resolve({ id: projectId }), searchParams: Promise.resolve({}) })).rejects.toThrow("not-found");
  });

  it("hydrates saved Overview and Research text when the editor is reopened", async () => {
    viewerMock.mockResolvedValue({ signedIn: true });
    const persisted = { id: revisionId, status: "draft", updated_at: version2,
      ...emptyProjectDraft, title: "Saved science project", category_id: categoryId,
      project_year: 2026, summary: "Persisted summary", problem_statement: "Persisted problem", references_text: null };
    const from = vi.fn((table: string) => table === "projects" ? chain({ id: projectId })
      : table === "project_revisions" ? chain([persisted]) : chain([{ id: categoryId, name: "Biology" }]));
    clientMock.mockResolvedValue(authenticatedClient(from) as never);
    const overview = renderToStaticMarkup(await EditProjectPage({ params: Promise.resolve({ id: projectId }), searchParams: Promise.resolve({}) }));
    expect(overview).toContain('value="Saved science project"');
    expect(overview).toContain("Persisted summary");
    const research = renderToStaticMarkup(await EditProjectPage({ params: Promise.resolve({ id: projectId }), searchParams: Promise.resolve({ step: "research" }) }));
    expect(research).toContain("Persisted problem");
    expect(research).toContain("Problem Statement");
  });

  it("checks final requirements on the server without submitting or changing the draft", async () => {
    const from = vi.fn((table: string) => table === "profiles" ? chain({ role: "student", account_status: "active" })
      : table === "projects" ? chain({ id: projectId })
        : table === "project_revisions" ? chain({ id: revisionId }) : chain([{ id: categoryId }]));
    clientMock.mockResolvedValue(authenticatedClient(from) as never);
    const result = await checkDraftReadiness(projectId, revisionId, emptyProjectDraft);
    expect(result).toMatchObject({ ok: true, errors: { title: expect.any(String), summary: expect.any(String), conclusion: expect.any(String) } });
    expect(from.mock.calls.map(call => call[0])).toEqual(["profiles", "projects", "project_revisions", "categories"]);
  });
});
