import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PublicMedia, PublicProjectDetail } from "@/lib/data/public";
import { isUuid, submissionErrors, type DraftErrors, type ProjectDraft } from "@/lib/validation/project-draft";

export type PreviewData = {
  project: PublicProjectDetail;
  revisionId: string;
  revisionNo: number;
  status: string;
  submittedAt: string | null;
  displayName: string;
  authorByline: string | null;
  errors: DraftErrors;
  mediaIssue: string | null;
  mediaStatuses: { id: string; name: string; status: string }[];
  publishedRevisionId: string | null;
  publicationState: string;
};

export async function getOwnedProjectPreview(projectId: string, ownerId: string): Promise<PreviewData | null> {
  if (!isUuid(projectId) || !isUuid(ownerId)) return null;
  const client = await createSupabaseServerClient();
  const { data: profile, error: profileError } = await client.from("profiles")
    .select("display_name,role,account_status").eq("id", ownerId).maybeSingle();
  if (profileError || profile?.role !== "student" || profile.account_status !== "active") return null;
  const { data: project, error: projectError } = await client.from("projects")
    .select("id,slug,publication_state,published_revision_id")
    .eq("id", projectId).eq("owner_id", ownerId).maybeSingle();
  if (projectError || !project) return null;
  const { data: revisions, error: revisionError } = await client.from("project_revisions")
    .select("id,revision_no,status,title,category_id,project_year,summary,problem_statement,objectives,methodology,results,conclusion,references_text,tags,author_byline,submitted_at")
    .eq("project_id", projectId).order("revision_no", { ascending: false }).limit(1);
  if (revisionError) throw new Error("Could not load the project revision.");
  const revision = revisions?.[0];
  if (!revision) return null;
  const { data: categories, error: categoryError } = await client.from("categories")
    .select("id,slug,name,is_active");
  if (categoryError) throw new Error("Could not load categories.");
  const category = (categories ?? []).find(item => item.id === revision.category_id);
  const active = new Set((categories ?? []).filter(item => item.is_active).map(item => item.id));
  const { data: mediaRows, error: mediaError } = await client.from("project_media")
    .select("id,media_type,mime_type,alt_text,is_cover,sort_order,validation_status,original_filename")
    .eq("revision_id", revision.id).order("sort_order", { ascending: true }).order("created_at", { ascending: true });
  if (mediaError) throw new Error("Could not load draft media.");
  const mediaStatuses = (mediaRows ?? []).map(item => ({ id: item.id, name: item.original_filename, status: item.validation_status }));
  const mediaIssue = mediaStatuses.some(item => item.status !== "accepted")
    ? "Attached media must be accepted before submission. Remove blocked or pending files in Media."
    : null;
  const media: PublicMedia[] = (mediaRows ?? []).filter(item => item.validation_status === "accepted")
    .map(item => ({
      id: item.id, url: `/api/media/${encodeURIComponent(item.id)}`,
      type: item.media_type as PublicMedia["type"], mimeType: item.mime_type,
      alt: item.alt_text, isCover: item.is_cover,
    }));
  const cover = media.find(item => item.type === "image" && item.isCover) ?? null;
  const draft: ProjectDraft = {
    title: revision.title, category_id: revision.category_id ?? "",
    project_year: revision.project_year?.toString() ?? "", summary: revision.summary,
    problem_statement: revision.problem_statement, objectives: revision.objectives,
    methodology: revision.methodology, results: revision.results, conclusion: revision.conclusion,
    references_text: revision.references_text ?? "", tags: revision.tags ?? [],
  };
  const displayName = profile.display_name?.trim() || "Student Author";
  const byline = revision.author_byline?.trim() || displayName;
  return {
    project: {
      id: project.id, slug: project.slug, title: revision.title || "Untitled draft",
      summary: revision.summary, category: { slug: category?.slug ?? "", name: category?.name ?? "Choose a category" },
      projectYear: revision.project_year ?? 0, authorByline: byline,
      publishedAt: "", cover, media, tags: revision.tags ?? [],
      sections: { problemStatement: revision.problem_statement, objectives: revision.objectives,
        methodology: revision.methodology, results: revision.results,
        conclusion: revision.conclusion, references: revision.references_text },
    },
    revisionId: revision.id, revisionNo: revision.revision_no, status: revision.status,
    submittedAt: revision.submitted_at, displayName, authorByline: revision.author_byline,
    errors: submissionErrors(draft, active), mediaIssue, mediaStatuses,
    publishedRevisionId: project.published_revision_id, publicationState: project.publication_state,
  };
}
