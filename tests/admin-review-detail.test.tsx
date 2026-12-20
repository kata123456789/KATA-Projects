import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@vercel/functions", () => ({ dangerouslyDeleteByTag: vi.fn(async () => undefined) }));
vi.mock("@/lib/auth/admin", () => ({ getAdminAccess: vi.fn() }));
vi.mock("@/lib/data/admin-review-detail", () => ({ getAdminReviewDetail: vi.fn() }));
vi.mock("@/components/projects/ProjectDetail", () => ({ ProjectDetail: ({ project, privatePreview }: { project: { title: string }; privatePreview: boolean }) =>
  <article data-private={privatePreview}>{project.title}</article> }));
vi.mock("@/components/admin/ReviewDecisionPanel", () => ({ ReviewDecisionPanel: ({ pending }: { pending: boolean }) =>
  <section data-pending={pending}>Review decision</section> }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
  notFound: vi.fn(() => { throw new Error("not-found"); }),
}));

import { getAdminAccess } from "@/lib/auth/admin";
import { getAdminReviewDetail } from "@/lib/data/admin-review-detail";
import { revalidatePath } from "next/cache";
import ReviewDetailPage from "../app/admin/reviews/[revisionId]/page";
import { POST } from "../app/api/admin/reviews/[revisionId]/decision/route";
import { dangerouslyDeleteByTag } from "@vercel/functions";

const revisionId = "11111111-1111-4111-8111-111111111111";
const accessMock = vi.mocked(getAdminAccess);
const detailMock = vi.mocked(getAdminReviewDetail);

function request(body: unknown) {
  return new Request(`http://localhost/api/admin/reviews/${revisionId}/decision`, {
    method: "POST", headers: { origin: "http://localhost", "content-type": "application/json" }, body: JSON.stringify(body),
  });
}
function adminClient(code?: string) {
  const rpc = vi.fn().mockResolvedValue({ error: code ? { code } : null });
  const revisionQuery = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => ({ data: { project_id: "project-1" }, error: null })) };
  revisionQuery.select.mockReturnValue(revisionQuery); revisionQuery.eq.mockReturnValue(revisionQuery);
  const from = vi.fn(() => revisionQuery);
  return { client: { rpc, from } as never, rpc, from };
}
const params = { params: Promise.resolve({ revisionId }) };

describe("admin review detail and endpoint", () => {
  beforeEach(() => { accessMock.mockReset(); detailMock.mockReset(); vi.mocked(revalidatePath).mockClear(); });

  it("denies a student before reading the detail or executing a decision", async () => {
    accessMock.mockResolvedValue({ kind: "forbidden", client: {} as never });
    await expect(ReviewDetailPage(params)).rejects.toThrow("not-found");
    const response = await POST(request({ decision: "approved" }), params);
    expect(response.status).toBe(403);
    expect(detailMock).not.toHaveBeenCalled();
  });

  it("renders the exact private submitted snapshot and attachment inventory", async () => {
    const { client } = adminClient();
    accessMock.mockResolvedValue({ kind: "admin", email: "", client });
    detailMock.mockResolvedValue({
      revisionId, revisionNo: 2, status: "pending_review", submittedAt: "2026-10-22T10:00:00Z",
      publishedRevisionId: "22222222-2222-4222-8222-222222222222", publicationState: "published",
      project: { title: "Submitted results", id: "", slug: "", summary: "", category: { slug: "", name: "" }, projectYear: 2026,
        authorByline: "Student", publishedAt: "", cover: null, media: [], tags: [], sections: { problemStatement: "", objectives: "", methodology: "", results: "", conclusion: "", references: null } },
      attachments: [{ id: "file", name: "report.pdf", type: "report_pdf", status: "accepted", url: "/api/media/file" }], review: null,
    });
    const html = renderToStaticMarkup(await ReviewDetailPage(params));
    expect(detailMock).toHaveBeenCalledWith(client, revisionId);
    expect(html).toContain('data-private="true"');
    expect(html).toContain("Submitted results");
    expect(html).toContain("An earlier approved version remains");
    expect(html).toContain("report.pdf");
    expect(html).toContain("/api/media/file");
    expect(html).toContain('data-pending="true"');
  });

  it("requires actionable feedback before calling the database", async () => {
    const { client, rpc } = adminClient();
    accessMock.mockResolvedValue({ kind: "admin", email: "", client });
    for (const feedback of ["", "   ", "!!!!!!!!!!!!"]) {
      const response = await POST(request({ decision: "rejected", feedback }), params);
      expect(response.status).toBe(400);
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("returns a 409 for a duplicate or invalid attachment decision", async () => {
    for (const code of ["40001", "23514"]) {
      const { client } = adminClient(code);
      accessMock.mockResolvedValue({ kind: "admin", email: "", client });
      const response = await POST(request({ decision: "approved" }), params);
      expect(response.status).toBe(409);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("sends only the chosen decision to the RPC and refreshes public routes after approval", async () => {
    const { client, rpc } = adminClient();
    accessMock.mockResolvedValue({ kind: "admin", email: "", client });
    const response = await POST(request({ decision: "approved", feedback: "Looks good" }), params);
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("review_revision", {
      target_revision: revisionId, requested_decision: "approved", review_feedback: "Looks good",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/discover");
    expect(revalidatePath).toHaveBeenCalledWith("/categories/[slug]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/reviews");
    // The replaced revision's images are purged from the CDN by project tag.
    expect(dangerouslyDeleteByTag).toHaveBeenCalledWith(["zsa-project-media-project-1"]);
  });
});
