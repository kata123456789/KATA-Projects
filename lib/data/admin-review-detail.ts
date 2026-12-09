import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PublicMedia, PublicProjectDetail } from "@/lib/data/public";
import { isUuid } from "@/lib/validation/project-draft";

export type AdminReviewDetail = {
  project: PublicProjectDetail;
  revisionId: string;
  revisionNo: number;
  status: string;
  submittedAt: string | null;
  publishedRevisionId: string | null;
  publicationState: string;
  attachments: { id: string; name: string; type: string; status: string; url: string | null }[];
  review: { decision: string; feedback: string | null; reviewedAt: string } | null;
};

export async function getAdminReviewDetail(client: SupabaseClient, revisionId: string): Promise<AdminReviewDetail | null> {
  if (!isUuid(revisionId)) return null;
  // The caller's authenticated session and admin RLS policies protect every read.
  const { data: revision, error: revisionError } = await client.from("project_revisions")
    .select("id,project_id,revision_no,status,title,category_id,project_year,summary,problem_statement,objectives,methodology,results,conclusion,references_text,tags,author_byline,submitted_at")
    .eq("id", revisionId).maybeSingle();
  if (revisionError) throw new Error("Could not load the submitted revision.");
  if (!revision || revision.status === "draft") return null;
  const [projectResult, categoryResult, mediaResult, reviewResult] = await Promise.all([
    client.from("projects").select("id,slug,publication_state,published_revision_id").eq("id", revision.project_id).maybeSingle(),
    client.from("categories").select("id,slug,name").eq("id", revision.category_id).maybeSingle(),
    client.from("project_media").select("id,media_type,mime_type,alt_text,is_cover,sort_order,validation_status,original_filename")
      .eq("revision_id", revisionId).order("sort_order", { ascending: true }).order("created_at", { ascending: true }),
    client.from("moderation_reviews").select("decision,feedback,reviewed_at").eq("revision_id", revisionId).maybeSingle(),
  ]);
  if (projectResult.error || categoryResult.error || mediaResult.error || reviewResult.error || !projectResult.data) {
    throw new Error("Could not load submission details.");
  }
  const project = projectResult.data;
  const category = categoryResult.data;
  const mediaRows = mediaResult.data ?? [];
  const media: PublicMedia[] = mediaRows.filter(row => row.validation_status === "accepted").map(row => ({
    id: row.id, url: `/api/media/${encodeURIComponent(row.id)}`,
    type: row.media_type, mimeType: row.mime_type, alt: row.alt_text, isCover: row.is_cover,
  }));
  const cover = media.find(item => item.type === "image" && item.isCover) ?? null;
  const review = reviewResult.data;
  return {
    project: {
      id: project.id, slug: project.slug, title: revision.title, summary: revision.summary,
      category: { slug: category?.slug ?? "", name: category?.name ?? "Category unavailable" },
      projectYear: revision.project_year ?? 0, authorByline: revision.author_byline,
      publishedAt: "", cover, media, tags: revision.tags ?? [],
      sections: {
        problemStatement: revision.problem_statement, objectives: revision.objectives,
        methodology: revision.methodology, results: revision.results,
        conclusion: revision.conclusion, references: revision.references_text,
      },
    },
    revisionId: revision.id, revisionNo: revision.revision_no, status: revision.status,
    submittedAt: revision.submitted_at, publishedRevisionId: project.published_revision_id,
    publicationState: project.publication_state,
    attachments: mediaRows.map(row => ({
      id: row.id, name: row.original_filename, type: row.media_type,
      status: row.validation_status,
      url: row.validation_status === "accepted" ? `/api/media/${encodeURIComponent(row.id)}` : null,
    })),
    review: review ? { decision: review.decision, feedback: review.feedback, reviewedAt: review.reviewed_at } : null,
  };
}
