import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export const REVIEW_PAGE_SIZE = 20;

export function parseReviewPage(value: unknown) {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

type RevisionRow = {
  id: string; project_id: string; title: string; category_id: string | null;
  author_byline: string | null; submitted_at: string | null;
};
type ProjectRow = { id: string; owner_id: string; publication_state: string; published_revision_id: string | null };
export type ReviewQueueItem = {
  id: string; title: string; category: string; student: string;
  submittedAt: string; publication: "New" | "Update";
};

export async function getReviewQueue(client: SupabaseClient, requestedPage: number) {
  // All reads use the caller's session and the existing admin RLS policy.
  const countQuery = client.from("project_revisions").select("id", { count: "exact", head: true }).eq("status", "pending_review");
  const { count, error: countError } = await countQuery;
  if (countError || count === null) throw new Error("Could not load the review queue.");
  const totalPages = Math.ceil(count / REVIEW_PAGE_SIZE);
  const page = Math.min(requestedPage, Math.max(totalPages, 1));
  if (count === 0) return { items: [] as ReviewQueueItem[], total: 0, page: 1, totalPages: 0 };

  const { data, error } = await client.from("project_revisions")
    .select("id,project_id,title,category_id,author_byline,submitted_at")
    .eq("status", "pending_review")
    .order("submitted_at", { ascending: true })
    .order("id", { ascending: true })
    .range((page - 1) * REVIEW_PAGE_SIZE, page * REVIEW_PAGE_SIZE - 1);
  if (error) throw new Error("Could not load the review queue.");
  const revisions = (data ?? []) as RevisionRow[];
  if (!revisions.length) return { items: [], total: count, page, totalPages };

  const projectIds = [...new Set(revisions.map(row => row.project_id))];
  const categoryIds = [...new Set(revisions.map(row => row.category_id).filter((id): id is string => !!id))];
  const { data: projects, error: projectError } = await client.from("projects")
    .select("id,owner_id,publication_state,published_revision_id").in("id", projectIds);
  if (projectError || (projects?.length ?? 0) !== projectIds.length) throw new Error("Could not load submission details.");
  const owners = [...new Set((projects as ProjectRow[]).map(row => row.owner_id))];
  const [categoryResult, profileResult] = await Promise.all([
    categoryIds.length ? client.from("categories").select("id,name").in("id", categoryIds) : Promise.resolve({ data: [], error: null }),
    client.from("profiles").select("id,display_name").in("id", owners),
  ]);
  if (categoryResult.error || profileResult.error) throw new Error("Could not load submission details.");
  const projectMap = new Map((projects as ProjectRow[]).map(row => [row.id, row]));
  const categoryMap = new Map((categoryResult.data ?? []).map(row => [row.id, row.name]));
  const profileMap = new Map((profileResult.data ?? []).map(row => [row.id, row.display_name]));
  return {
    items: revisions.map(row => {
      const project = projectMap.get(row.project_id)!;
      return {
        id: row.id,
        title: row.title,
        category: row.category_id ? categoryMap.get(row.category_id) ?? "Category unavailable" : "Category unavailable",
        student: row.author_byline?.trim() || profileMap.get(project.owner_id)?.trim() || "Student",
        submittedAt: row.submitted_at ?? "",
        publication: project.published_revision_id ? "Update" as const : "New" as const,
      };
    }),
    total: count, page, totalPages,
  };
}
