import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicProjectBySlug } from "../lib/data/public";

const mockClient = vi.mocked(createSupabaseServerClient);

function query(data: unknown) {
  const builder = {
    select: vi.fn(), eq: vi.fn(), order: vi.fn(), maybeSingle: vi.fn(),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data, error: null }).then(resolve),
  };
  builder.select.mockReturnValue(builder);
  builder.eq.mockReturnValue(builder);
  builder.order.mockReturnValue(builder);
  builder.maybeSingle.mockResolvedValue({ data, error: null });
  return builder;
}

describe("public project detail query boundary", () => {
  beforeEach(() => mockClient.mockReset());

  it("returns no detail or media for a hidden slug", async () => {
    const content = query(null);
    const from = vi.fn().mockReturnValue(content);
    mockClient.mockResolvedValue({ from } as never);
    expect(await getPublicProjectBySlug("hidden-draft-fixture")).toBeNull();
    expect(from).toHaveBeenCalledOnce();
    expect(from).toHaveBeenCalledWith("public_project_content");
    expect(content.eq).toHaveBeenCalledWith("slug", "hidden-draft-fixture");
  });

  it("scopes media to the approved revision supplied by the public view", async () => {
    const revisionId = "99999999-9999-4999-8999-999999999999";
    const content = query({
      id: "11111111-1111-4111-8111-111111111111", slug: "approved-query-fixture",
      revision_id: revisionId, title: "Approved title", summary: "Approved summary",
      category_slug: "physics", category_name: "Physics", project_year: 2026,
      author_byline: "Approved byline", published_at: "2026-10-01T00:00:00Z",
      problem_statement: "Approved problem", objectives: "Approved objectives",
      methodology: "Approved method", results: "Approved results",
      conclusion: "Approved conclusion", references_text: null, tags: [],
    });
    const media = query([{
      id: "22222222-2222-4222-8222-222222222222", revision_id: revisionId,
      media_type: "image", mime_type: "image/jpeg", alt_text: "Approved photo",
      is_cover: true, sort_order: 0,
    }]);
    const from = vi.fn((table: string) => table === "public_project_content" ? content : media);
    mockClient.mockResolvedValue({ from } as never);
    const result = await getPublicProjectBySlug("approved-query-fixture");
    expect(from.mock.calls.map(call => call[0])).toEqual(["public_project_content", "public_project_media"]);
    expect(media.eq).toHaveBeenCalledWith("revision_id", revisionId);
    expect(result?.sections.problemStatement).toBe("Approved problem");
    expect(result?.cover?.url).toBe("/api/media/public/22222222-2222-4222-8222-222222222222");
    expect(JSON.stringify(result)).not.toContain("storage_key");
  });

  it("uses the image fallback when approved media has no designated cover", async () => {
    const revisionId = "99999999-9999-4999-8999-999999999999";
    const content = query({
      id: "11111111-1111-4111-8111-111111111111", slug: "no-cover-fixture",
      revision_id: revisionId, title: "No cover", summary: "Approved summary",
      category_slug: "physics", category_name: "Physics", project_year: 2026,
      author_byline: null, published_at: "2026-10-01T00:00:00Z",
      problem_statement: "Approved problem", objectives: "Approved objectives",
      methodology: "Approved method", results: "Approved results",
      conclusion: "Approved conclusion", references_text: null, tags: [],
    });
    const media = query([{
      id: "22222222-2222-4222-8222-222222222222", revision_id: revisionId,
      media_type: "image", mime_type: "image/jpeg", alt_text: "Gallery photo",
      is_cover: false, sort_order: 0,
    }]);
    const from = vi.fn((table: string) => table === "public_project_content" ? content : media);
    mockClient.mockResolvedValue({ from } as never);
    const result = await getPublicProjectBySlug("no-cover-fixture");
    expect(result?.cover).toBeNull();
    expect(result?.media).toHaveLength(1);
    expect(result?.media[0].url).toBe("/api/media/public/22222222-2222-4222-8222-222222222222");
  });
});
