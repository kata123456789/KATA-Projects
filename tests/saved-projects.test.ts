import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSavedPublicProjects, parseSavedPage } from "../lib/data/saved";
import { toggleSavedProject } from "../app/actions/saved-projects";

const clientMock = vi.mocked(createSupabaseServerClient);
const userA = "11111111-1111-4111-8111-111111111111";
const userB = "22222222-2222-4222-8222-222222222222";
const projectId = "aaaaaaaa-0000-4000-8000-000000000001";

function chain(value: unknown, count?: number) {
  const query = {
    select: vi.fn(), eq: vi.fn(), in: vi.fn(), order: vi.fn(), range: vi.fn(), maybeSingle: vi.fn(),
    then: (resolve: (result: unknown) => unknown) => Promise.resolve({ data: value, error: null, count }).then(resolve),
  };
  for (const method of ["select", "eq", "in", "order", "range"] as const) query[method].mockReturnValue(query);
  query.maybeSingle.mockResolvedValue({ data: value, error: null });
  return query;
}

describe("saved projects public boundary", () => {
  beforeEach(() => clientMock.mockReset());

  it("validates the page number", () => {
    expect(parseSavedPage("2")).toBe(2);
    expect(parseSavedPage("0")).toBe(1);
    expect(parseSavedPage("9999999")).toBe(1);
    expect(parseSavedPage(["2"])).toBe(1);
  });

  it("batches twelve bookmarks into one public content and one media query", async () => {
    const ids = Array.from({ length: 12 }, (_, index) => `aaaaaaaa-0000-4000-8000-${String(index + 1).padStart(12, "0")}`);
    const saved = chain(ids.map(id => ({ project_id: id })), 12);
    const content = chain(ids.map((id, index) => ({
      id, slug: `public-${index}`, revision_id: `bbbbbbbb-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      title: `Project ${index}`, summary: "Approved summary", category_slug: "physics", category_name: "Physics",
      project_year: 2026, author_byline: null, published_at: "2026-10-01T00:00:00Z",
    })));
    const media = chain([]);
    const from = vi.fn((table: string) => table === "saved_projects" ? saved : table === "public_project_content" ? content : media);
    clientMock.mockResolvedValue({ from } as never);

    const result = await getSavedPublicProjects(userA, 1);
    expect(result.items).toHaveLength(12);
    expect(result.totalPages).toBe(1);
    expect(saved.eq).toHaveBeenCalledWith("user_id", userA);
    expect(saved.range).toHaveBeenCalledWith(0, 11);
    expect(content.in).toHaveBeenCalledWith("id", ids);
    expect(from.mock.calls.map(call => call[0])).toEqual(["saved_projects", "public_project_content", "public_project_media"]);
  });

  it("does not return an unpublished saved item or fetch its media", async () => {
    const saved = chain([{ project_id: projectId }], 1);
    const content = chain([]); // The approved public view no longer exposes the project.
    const from = vi.fn((table: string) => table === "saved_projects" ? saved : content);
    clientMock.mockResolvedValue({ from } as never);

    const result = await getSavedPublicProjects(userA, 1);
    expect(result.items).toEqual([]);
    expect(from.mock.calls.map(call => call[0])).toEqual(["saved_projects", "public_project_content"]);
    expect(JSON.stringify(result)).not.toContain(projectId);
  });

  it("uses owner scope even when another user's bookmark exists", async () => {
    const saved = chain([], 0); // RLS result for user B.
    const from = vi.fn(() => saved);
    clientMock.mockResolvedValue({ from } as never);
    const result = await getSavedPublicProjects(userB, 1);
    expect(result.items).toEqual([]);
    expect(saved.eq).toHaveBeenCalledWith("user_id", userB);
    expect(from).toHaveBeenCalledTimes(1);
  });
});

describe("bookmark server mutation", () => {
  beforeEach(() => clientMock.mockReset());

  it("saves idempotently, persists for the next login, and unsaves for the authenticated owner", async () => {
    const rows = new Set<string>();
    let signedInAs: string | null = userA;
    const upsert = vi.fn(async ({ user_id, project_id }: { user_id: string; project_id: string }) => {
      rows.add(`${user_id}:${project_id}`);
      return { error: null };
    });
    const deletion = { eq: vi.fn() };
    deletion.eq.mockImplementation((column: string, value: string) => {
      if (column === "project_id") {
        rows.delete(`${signedInAs}:${value}`);
        return Promise.resolve({ error: null });
      }
      return deletion;
    });
    const from = vi.fn((table: string) => table === "saved_projects"
      ? { upsert, delete: () => deletion }
      : table === "profiles" ? chain({ account_status: "active" }) : chain({ id: projectId }));
    clientMock.mockImplementation(async () => ({
      auth: { getClaims: async () => ({ data: signedInAs ? { claims: { sub: signedInAs } } : null, error: null }) },
      from,
    }) as never);

    await toggleSavedProject(projectId, true);
    await toggleSavedProject(projectId, true);
    expect(rows.size).toBe(1);
    expect(upsert).toHaveBeenCalledWith({ user_id: userA, project_id: projectId }, { onConflict: "user_id,project_id", ignoreDuplicates: true });
    signedInAs = null;
    await expect(toggleSavedProject(projectId, false)).rejects.toThrow("Log in");
    expect(rows.has(`${userA}:${projectId}`)).toBe(true);
    signedInAs = userA;
    await toggleSavedProject(projectId, false);
    expect(rows.size).toBe(0);
    expect(deletion.eq).toHaveBeenCalledWith("user_id", userA);
  });

  it("denies a guest and a project absent from the public view", async () => {
    clientMock.mockResolvedValue({ auth: { getClaims: async () => ({ data: null, error: null }) } } as never);
    await expect(toggleSavedProject(projectId, true)).rejects.toThrow("Log in");
    const from = vi.fn((table: string) => table === "profiles" ? chain({ account_status: "active" }) : chain(null));
    clientMock.mockResolvedValue({ auth: { getClaims: async () => ({ data: { claims: { sub: userA } }, error: null }) }, from } as never);
    await expect(toggleSavedProject(projectId, true)).rejects.toThrow("no longer public");
    expect(from).not.toHaveBeenCalledWith("saved_projects");
  });
});
