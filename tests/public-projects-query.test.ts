import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicProjects } from "../lib/data/public";
import { parsePublicProjectFilters } from "../lib/data/public-input";

const clientMock = vi.mocked(createSupabaseServerClient);

type Result = { data: unknown; error: { code?: string; message: string } | null; count?: number | null };
function builder(result: Result) {
  const q = {
    then: (resolve: (value: Result) => unknown) => Promise.resolve(result).then(resolve),
  } as Record<string, ReturnType<typeof vi.fn>> & { then: (resolve: (value: Result) => unknown) => Promise<unknown> };
  for (const method of ["select", "eq", "in", "order", "range", "textSearch"]) q[method] = vi.fn(() => q);
  return q;
}

const row = {
  id: "11111111-1111-4111-8111-111111111111", slug: "approved", revision_id: "99999999-9999-4999-8999-999999999999",
  title: "Approved", summary: "Summary", category_slug: "physics", category_name: "Physics",
  project_year: 2026, author_byline: null, published_at: "2026-10-01T00:00:00Z",
};

describe("public project list query", () => {
  beforeEach(() => clientMock.mockReset());

  it("fetches the page and its exact total in one content query", async () => {
    const content = builder({ data: [row], error: null, count: 13 });
    const media = builder({ data: [], error: null });
    const from = vi.fn((table: string) => table === "public_project_content" ? content : media);
    clientMock.mockResolvedValue({ from } as never);
    const page = await getPublicProjects({ ...parsePublicProjectFilters({}), q: "water", years: [2026] });
    expect(from.mock.calls.map(call => call[0])).toEqual(["public_project_content", "public_project_media"]);
    expect(content.select).toHaveBeenCalledWith(expect.any(String), { count: "exact" });
    expect(content.textSearch).toHaveBeenCalledWith("search_document", "water", { type: "websearch", config: "english" });
    expect(content.in).toHaveBeenCalledWith("project_year", [2026]);
    expect(content.range).toHaveBeenCalledWith(0, 11);
    expect(page).toMatchObject({ total: 13, totalPages: 2, page: 1 });
    expect(page.items.map(item => item.id)).toEqual([row.id]);
  });

  it("reports the real total, with no items, for a page past the end", async () => {
    const content = builder({ data: null, error: { code: "PGRST103", message: "range" }, count: null });
    const head = builder({ data: null, error: null, count: 5 });
    const from = vi.fn().mockReturnValueOnce(content).mockReturnValueOnce(head);
    clientMock.mockResolvedValue({ from } as never);
    const page = await getPublicProjects({ ...parsePublicProjectFilters({}), q: "water", page: 9 });
    expect(head.select).toHaveBeenCalledWith("id", { count: "exact", head: true });
    expect(head.textSearch).toHaveBeenCalledWith("search_document", "water", expect.anything());
    expect(page).toEqual({ items: [], page: 9, pageSize: 12, total: 5, totalPages: 1 });
  });

  it("does not hide other query failures", async () => {
    const content = builder({ data: null, error: { code: "42501", message: "denied" } });
    clientMock.mockResolvedValue({ from: () => content } as never);
    await expect(getPublicProjects(parsePublicProjectFilters({}))).rejects.toThrow("Public archive query failed");
  });
});
