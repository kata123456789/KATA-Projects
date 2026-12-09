import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/supabase/admin-session", () => ({ createAdminSessionClient: vi.fn() }));
vi.mock("@/lib/auth/admin", () => ({ getAdminAccess: vi.fn() }));
vi.mock("@/components/admin/ReviewQueueRefresh", () => ({ ReviewQueueRefresh: () => <button>Refresh queue</button> }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
  notFound: vi.fn(() => { throw new Error("not-found"); }),
}));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminSessionClient } from "@/lib/supabase/admin-session";
import { getAdminAccess } from "@/lib/auth/admin";
import { getReviewQueue, parseReviewPage } from "@/lib/data/admin-reviews";
import ReviewsPage from "../app/admin/reviews/page";
import { GET } from "../app/api/admin/reviews/route";

const accessMock = vi.mocked(getAdminAccess);
const clientMock = vi.mocked(createSupabaseServerClient);
const adminSessionMock = vi.mocked(createAdminSessionClient);
const ownerId = "11111111-1111-4111-8111-111111111111";
const projectId = "22222222-2222-4222-8222-222222222222";
const categoryId = "33333333-3333-4333-8333-333333333333";
const revisionId = "44444444-4444-4444-8444-444444444444";

function query(result: { data?: unknown; count?: number | null; error?: unknown }) {
  const response = { data: result.data ?? null, count: result.count ?? null, error: result.error ?? null };
  const q = {
    select: vi.fn(), eq: vi.fn(), in: vi.fn(), order: vi.fn(), range: vi.fn(), maybeSingle: vi.fn(),
    then: (resolve: (value: typeof response) => unknown) => Promise.resolve(response).then(resolve),
  };
  for (const method of ["select", "eq", "in", "order", "range"] as const) q[method].mockReturnValue(q);
  q.maybeSingle.mockResolvedValue(response);
  return q;
}

function queueClient(total = 1) {
  const count = query({ count: total });
  const revisions = query({ data: [{ id: revisionId, project_id: projectId, title: "Water filter study", category_id: categoryId, author_byline: "Student A", submitted_at: "2026-10-22T08:00:00Z" }] });
  const projects = query({ data: [{ id: projectId, owner_id: ownerId, publication_state: "published", published_revision_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }] });
  const categories = query({ data: [{ id: categoryId, name: "Engineering" }] });
  const profiles = query({ data: [{ id: ownerId, display_name: "Private label" }] });
  const from = vi.fn((table: string) => table === "project_revisions" ? (from.mock.calls.filter(call => call[0] === table).length === 1 ? count : revisions)
    : table === "projects" ? projects : table === "categories" ? categories : profiles);
  return { client: { from } as never, count, revisions, projects, categories, profiles, from };
}

describe("admin review access", () => {
  beforeEach(() => { accessMock.mockReset(); clientMock.mockReset(); adminSessionMock.mockReset(); });

  it("rejects guests before queue reads on both page and API", async () => {
    accessMock.mockResolvedValue({ kind: "guest", client: {} as never });
    await expect(ReviewsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("redirect:/admin/login?next=/admin/reviews");
    const response = await GET(new Request("http://localhost/api/admin/reviews"));
    expect(response.status).toBe(401);
    expect(clientMock).not.toHaveBeenCalled();
  });

  it("rejects students before queue reads on both page and API", async () => {
    accessMock.mockResolvedValue({ kind: "forbidden", client: {} as never });
    await expect(ReviewsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("not-found");
    const response = await GET(new Request("http://localhost/api/admin/reviews"));
    expect(response.status).toBe(403);
    expect(clientMock).not.toHaveBeenCalled();
  });

  it("checks a live trusted profile from the admin session only, never a user-controlled role claim", async () => {
    const profile = query({ data: { role: "student", account_status: "active" } });
    adminSessionMock.mockResolvedValue({ auth: { getUser: async () => ({ data: { user: { id: ownerId } }, error: null }) }, from: () => profile } as never);
    const { getAdminAccess: realAccess } = await vi.importActual<typeof import("@/lib/auth/admin")>("@/lib/auth/admin");
    expect((await realAccess()).kind).toBe("forbidden");
    expect(profile.eq).toHaveBeenCalledWith("id", ownerId);
    profile.maybeSingle.mockResolvedValue({ data: { role: "admin", account_status: "active" }, count: null, error: null });
    expect((await realAccess()).kind).toBe("admin");
    // The student session cookie is never consulted for admin authority.
    expect(clientMock).not.toHaveBeenCalled();
  });

  it("shows a real admin queue with accessible table and stacked row markup", async () => {
    const setup = queueClient();
    accessMock.mockResolvedValue({ kind: "admin", email: "", client: setup.client });
    const html = renderToStaticMarkup(await ReviewsPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Water filter study");
    expect(html).toContain("Engineering");
    expect(html).toContain("Student A");
    expect(html).toContain("Update");
    expect(html).toContain('aria-label="Pending submissions"');
    expect(html).toContain("admin-review-table");
    expect(html).toContain("admin-review-cards");
    expect(html).toContain(`/admin/reviews/${revisionId}`);
    const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    expect(css).toMatch(/@media \(max-width: 800px\)[\s\S]*\.admin-table-wrap \{ display: none; \}[\s\S]*\.admin-review-cards \{ display: grid;/);
  });

  it("returns admin queue JSON without shared caching", async () => {
    const setup = queueClient();
    accessMock.mockResolvedValue({ kind: "admin", email: "", client: setup.client });
    const response = await GET(new Request("http://localhost/api/admin/reviews?page=1"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect((await response.json()).items[0].id).toBe(revisionId);
  });
});

describe("admin queue query", () => {
  it("selects only pending revisions, oldest first, with stable paging", async () => {
    const setup = queueClient(25);
    const result = await getReviewQueue(setup.client, 2);
    expect(result).toMatchObject({ total: 25, page: 2, totalPages: 2 });
    expect(setup.count.eq).toHaveBeenCalledWith("status", "pending_review");
    expect(setup.revisions.eq).toHaveBeenCalledWith("status", "pending_review");
    expect(setup.revisions.order.mock.calls).toEqual([["submitted_at", { ascending: true }], ["id", { ascending: true }]]);
    expect(setup.revisions.range).toHaveBeenCalledWith(20, 39);
    expect(result.items[0].publication).toBe("Update");
  });

  it("clamps invalid or out-of-range pages", async () => {
    expect(parseReviewPage("0")).toBe(1);
    expect(parseReviewPage("2x")).toBe(1);
    expect(parseReviewPage(["2"])).toBe(1);
    expect(parseReviewPage("3")).toBe(3);
    const setup = queueClient(1);
    const result = await getReviewQueue(setup.client, 99);
    expect(result.page).toBe(1);
    expect(setup.revisions.range).toHaveBeenCalledWith(0, 19);
  });

  it("returns a real zero count without requesting unrelated records", async () => {
    const count = query({ count: 0 });
    const from = vi.fn(() => count);
    expect(await getReviewQueue({ from } as never, 1)).toEqual({ items: [], total: 0, page: 1, totalPages: 0 });
    expect(from).toHaveBeenCalledTimes(1);
  });
});
