import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/auth/viewer", () => {
  const getCurrentViewer = vi.fn();
  return { getCurrentViewer, getCurrentStudentId: vi.fn(async () => (await getCurrentViewer())?.signedIn ? "11111111-1111-4111-8111-111111111111" : null) };
});
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
  notFound: vi.fn(() => { throw new Error("not-found"); }),
}));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentViewer } from "@/lib/auth/viewer";
import DashboardPage from "../app/dashboard/(home)/page";
import { ProtectedFallback } from "../lib/auth/protected-fallback";
import {
  dashboardActions, dashboardStatus, getDashboardProjects, pageDashboardProjects,
  parseDashboardFilter, parseDashboardPage, selectDashboardProjects,
  type DashboardProject,
} from "../lib/data/dashboard";

const userA = "11111111-1111-4111-8111-111111111111";
const userB = "22222222-2222-4222-8222-222222222222";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
const publishedId = "bbbbbbbb-0000-4000-8000-000000000001";
const now = "2026-10-22T10:00:00Z";
const clientMock = vi.mocked(createSupabaseServerClient);
const viewerMock = vi.mocked(getCurrentViewer);

function project(overrides: Partial<DashboardProject> = {}): DashboardProject {
  return {
    id, slug: "my-project", publication_state: "not_published", published_revision_id: null,
    updated_at: now, title: "My science project", categoryName: "Biology", projectYear: 2026,
    latestStatus: "draft", latestRevisionId: publishedId, updatedAt: now, ...overrides,
  };
}

function query(data: unknown) {
  const result = { data, error: null };
  const q = { select: vi.fn(), eq: vi.fn(), in: vi.fn(), order: vi.fn(), range: vi.fn(), maybeSingle: vi.fn(), then: (resolve: (value: typeof result) => unknown) => Promise.resolve(result).then(resolve) };
  for (const method of ["select", "eq", "in", "order", "range"] as const) q[method].mockReturnValue(q);
  q.maybeSingle.mockResolvedValue(result);
  return q;
}

describe("dashboard ownership and rendering", () => {
  beforeEach(() => { clientMock.mockReset(); viewerMock.mockReset(); });

  it("redirects guests before reading project data", async () => {
    viewerMock.mockResolvedValue({ signedIn: false });
    await expect(DashboardPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("redirect:/login?next=/dashboard");
    expect(clientMock).not.toHaveBeenCalled();
  });

  it("shows a genuine empty account with zero counts and a create link", async () => {
    viewerMock.mockResolvedValue({ signedIn: true });
    const projects = query([]);
    clientMock.mockResolvedValue({ auth: { getClaims: async () => ({ data: { claims: { sub: userA } }, error: null }) }, from: () => projects } as never);
    const html = renderToStaticMarkup(await DashboardPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("No projects yet");
    expect(html).toContain("My projects");
    expect(html).toContain('href="/dashboard/projects/new"');
    expect(html).not.toContain("My science project");
    expect(projects.eq).toHaveBeenCalledWith("owner_id", userA);
  });

  it("uses only owner IDs for project and revision reads", async () => {
    const own = query([{ id, slug: "mine", publication_state: "not_published", published_revision_id: null, updated_at: now }]);
    const revisions = query([{ id: publishedId, project_id: id, revision_no: 1, status: "draft", title: "", category_id: null, project_year: null, updated_at: now }]);
    const from = vi.fn((table: string) => table === "projects" ? own : revisions);
    clientMock.mockResolvedValue({ from } as never);
    const result = await getDashboardProjects(userA, "all", 1);
    expect(result.total).toBe(1);
    expect(result.items[0].title).toBe("Untitled draft");
    expect(own.eq).toHaveBeenCalledWith("owner_id", userA);
    expect(revisions.in).toHaveBeenCalledWith("project_id", [id]);
    expect(from.mock.calls.map(call => call[0])).toEqual(["projects", "project_revisions", "project_media"]);
    expect(revisions.in).toHaveBeenCalledWith("revision_id", [publishedId]);
  });

  it("returns the same not-found result for another student's UUID and a missing UUID", async () => {
    viewerMock.mockResolvedValue({ signedIn: true });
    const lookup = query(null);
    clientMock.mockResolvedValue({ auth: { getClaims: async () => ({ data: { claims: { sub: userA } }, error: null }) }, from: () => lookup } as never);
    for (const target of [id, "aaaaaaaa-0000-4000-8000-000000000099"]) {
      await expect(ProtectedFallback({ path: `/dashboard/projects/${target}`, title: "Project status", projectId: target })).rejects.toThrow("not-found");
    }
    expect(lookup.eq).toHaveBeenCalledWith("owner_id", userA);
    expect(lookup.eq).not.toHaveBeenCalledWith("owner_id", userB);
  });

  it("opens only the owner's private status placeholder", async () => {
    viewerMock.mockResolvedValue({ signedIn: true });
    const lookup = query({ id });
    clientMock.mockResolvedValue({ auth: { getClaims: async () => ({ data: { claims: { sub: userA } }, error: null }) }, from: () => lookup } as never);
    const html = renderToStaticMarkup(await ProtectedFallback({ path: `/dashboard/projects/${id}`, title: "Project status", projectId: id }));
    expect(html).toContain("Project status");
    expect(lookup.eq).toHaveBeenCalledWith("owner_id", userA);
  });
});

describe("project status mapping", () => {
  it("shows every requested state and appropriate actions", () => {
    const cases: { item: DashboardProject; publication: string; revision: string | null; actions: string[] }[] = [
      { item: project(), publication: "Not published", revision: "Draft", actions: ["Continue Editing", "View Status"] },
      { item: project({ latestStatus: "pending_review" }), publication: "Not published", revision: "In Review", actions: ["View Submitted Version", "View Status"] },
      { item: project({ latestStatus: "changes_requested" }), publication: "Not published", revision: "Changes Requested", actions: ["Read Feedback", "Create Revision"] },
      { item: project({ latestStatus: "rejected" }), publication: "Not published", revision: "Rejected", actions: ["Read Feedback", "Create Revision"] },
      { item: project({ publication_state: "published", published_revision_id: publishedId, latestStatus: "approved" }), publication: "Published", revision: null, actions: ["View Public Page", "Create Update", "View Status"] },
      { item: project({ publication_state: "unpublished", latestStatus: "approved" }), publication: "Unpublished", revision: "Revision: Approved", actions: ["View Status"] },
      { item: project({ publication_state: "published", published_revision_id: publishedId, latestStatus: "pending_review", latestRevisionId: "bbbbbbbb-0000-4000-8000-000000000002" }), publication: "Published", revision: "Update: In Review", actions: ["View Submitted Version", "View Public Page", "View Status"] },
    ];
    for (const { item, publication, revision, actions } of cases) {
      expect(dashboardStatus(item)).toEqual({ publication, revision });
      expect(dashboardActions(item).map(action => action.label)).toEqual(actions);
    }
  });

  it("uses the latest revision, last edit date, live counts, and filters", () => {
    const rows = selectDashboardProjects([
      { id, slug: "mine", publication_state: "published", published_revision_id: publishedId, updated_at: "2026-10-01T00:00:00Z" },
      { id: userB, slug: "second", publication_state: "not_published", published_revision_id: null, updated_at: "2026-10-10T00:00:00Z" },
    ], [
      { id: publishedId, project_id: id, revision_no: 1, status: "approved", title: "Published title", category_id: null, project_year: 2025, updated_at: "2026-10-01T00:00:00Z" },
      { id: "bbbbbbbb-0000-4000-8000-000000000002", project_id: id, revision_no: 2, status: "pending_review", title: "New title", category_id: null, project_year: 2026, updated_at: now },
    ], new Map());
    expect(rows[0].title).toBe("New title");
    expect(rows[0].updatedAt).toBe(now);
    const all = pageDashboardProjects(rows, "all", 1);
    expect([all.total, all.published, all.pendingReview]).toEqual([2, 1, 1]);
    expect(pageDashboardProjects(rows, "in-review", 1).items.map(row => row.id)).toEqual([id]);
    expect(pageDashboardProjects(rows, "published", 1).items.map(row => row.id)).toEqual([id]);
    expect(parseDashboardPage("2")).toBe(2);
    expect(parseDashboardPage("0")).toBe(1);
    expect(parseDashboardFilter("unknown")).toBe("all");
  });
});
