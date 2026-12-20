import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation/project-draft";

export type ProjectStatus = {
  title: string;
  slug: string;
  publicationState: "not_published" | "published" | "unpublished";
  publishedRevisionNo: number | null;
  /** Was public once and is not now because the owner withdrew it. */
  withdrawn: boolean;
  /** Has a submitted version, so deleting keeps that history privately for administrators. */
  hasHistory: boolean;
  latest: {
    id: string;
    revisionNo: number;
    status: "draft" | "pending_review" | "approved" | "changes_requested" | "rejected";
    submittedAt: string | null;
  };
  review: {
    revisionNo: number;
    decision: "approved" | "changes_requested" | "rejected";
    feedback: string | null;
    reviewedAt: string;
  } | null;
};

export async function getOwnedProjectStatus(projectId: string, ownerId: string): Promise<ProjectStatus | null> {
  if (!isUuid(projectId) || !isUuid(ownerId)) return null;
  const client = await createSupabaseServerClient();
  const { data: project, error: projectError } = await client.from("projects")
    .select("id,slug,publication_state,published_revision_id,first_published_at")
    .eq("id", projectId).eq("owner_id", ownerId).maybeSingle();
  if (projectError || !project) return null;
  const { data: revisions, error: revisionError } = await client.from("project_revisions")
    .select("id,revision_no,status,title,submitted_at")
    .eq("project_id", projectId).order("revision_no", { ascending: false }).limit(2);
  if (revisionError) throw new Error("Could not load project status.");
  const latest = revisions?.[0];
  if (!latest) return null;
  const reviewRevision = latest.status === "draft" ? revisions?.[1] : latest;
  const [{ data: review, error: reviewError }, { data: published, error: publishedError }] = await Promise.all([
    reviewRevision ? client.from("moderation_reviews")
      .select("decision,feedback,reviewed_at").eq("revision_id", reviewRevision.id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    project.published_revision_id ? client.from("project_revisions")
      .select("revision_no").eq("id", project.published_revision_id)
      .eq("project_id", project.id).eq("status", "approved").maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (reviewError || publishedError) throw new Error("Could not load project status.");
  return {
    title: latest.title?.trim() || "Untitled draft", slug: project.slug,
    publicationState: project.publication_state,
    publishedRevisionNo: published?.revision_no ?? null,
    withdrawn: project.publication_state === "not_published" && project.first_published_at !== null,
    hasHistory: latest.status !== "draft" || (revisions?.length ?? 0) > 1,
    latest: { id: latest.id, revisionNo: latest.revision_no, status: latest.status,
      submittedAt: latest.submitted_at },
    review: review && reviewRevision ? {
      revisionNo: reviewRevision.revision_no, decision: review.decision,
      feedback: review.feedback, reviewedAt: review.reviewed_at,
    } : null,
  };
}
