import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { getAdminReviewDetail } from "@/lib/data/admin-review-detail";

const revisionId = "11111111-1111-4111-8111-111111111111";

function query(data: unknown) {
  const result = { data, error: null };
  const q = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), maybeSingle: vi.fn(), then: (done: (value: typeof result) => unknown) => Promise.resolve(result).then(done) };
  q.select.mockReturnValue(q); q.eq.mockReturnValue(q); q.order.mockReturnValue(q);
  q.maybeSingle.mockResolvedValue(result);
  return q;
}

describe("admin review snapshot data", () => {
  it("selects the requested immutable revision and provides accepted media through authorized routes", async () => {
    const revision = query({ id: revisionId, project_id: "project", revision_no: 3, status: "pending_review",
      title: "Exact submitted title", category_id: "category", project_year: 2026,
      summary: "Exact submitted summary", problem_statement: "Problem", objectives: "Objectives", methodology: "Method",
      results: "Results", conclusion: "Conclusion", references_text: "References", tags: ["test"], author_byline: "Author", submitted_at: "2026-10-22T10:00:00Z" });
    const project = query({ id: "project", slug: "stable-slug", publication_state: "published", published_revision_id: "older" });
    const category = query({ id: "category", slug: "engineering", name: "Engineering" });
    const media = query([
      { id: "image", media_type: "image", mime_type: "image/jpeg", alt_text: "Experiment", is_cover: true, sort_order: 0, validation_status: "accepted", original_filename: "experiment.jpg" },
      { id: "pdf", media_type: "report_pdf", mime_type: "application/pdf", alt_text: null, is_cover: false, sort_order: 1, validation_status: "accepted", original_filename: "report.pdf" },
      { id: "blocked", media_type: "image", mime_type: "image/png", alt_text: null, is_cover: false, sort_order: 2, validation_status: "blocked", original_filename: "blocked.png" },
    ]);
    const review = query(null);
    const tables = { project_revisions: revision, projects: project, categories: category, project_media: media, moderation_reviews: review };
    const from = vi.fn((name: keyof typeof tables) => tables[name]);
    const result = await getAdminReviewDetail({ from } as never, revisionId);
    expect(revision.eq).toHaveBeenCalledWith("id", revisionId);
    expect(media.eq).toHaveBeenCalledWith("revision_id", revisionId);
    expect(result?.project.title).toBe("Exact submitted title");
    expect(result?.project.sections.results).toBe("Results");
    expect(result?.project.cover?.url).toBe("/api/media/image");
    expect(result?.project.media.map(item => item.url)).toEqual(["/api/media/image", "/api/media/pdf"]);
    expect(result?.attachments[2]).toMatchObject({ name: "blocked.png", status: "blocked", url: null });
    expect(JSON.stringify(result)).not.toContain("storage_key");
  });
});
