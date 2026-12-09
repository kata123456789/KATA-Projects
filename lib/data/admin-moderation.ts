import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export const ADMIN_PAGE_SIZE = 20;
export function parseAdminPage(value: unknown) {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}
export function parseAdminSearch(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 80).replace(/[%_,()]/g, " ") : "";
}

export async function getAdminReports(client: SupabaseClient, page: number, status: string) {
  const filter = status === "resolved" || status === "dismissed" ? status : "open";
  const base = () => client.from("content_reports").select("id,project_id,reason,details,status,created_at,resolved_at").eq("status", filter);
  const { count, error: countError } = await client.from("content_reports").select("id", { count: "exact", head: true }).eq("status", filter);
  if (countError) throw new Error("Could not load reports.");
  const total = count ?? 0;
  const { data, error } = await base().order("created_at", { ascending: false }).order("id", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (error) throw new Error("Could not load reports.");
  const rows = data ?? [];
  const ids = [...new Set(rows.map(row => row.project_id))];
  const { data: projects, error: projectError } = ids.length
    ? await client.from("projects").select("id,slug,publication_state,published_revision_id").in("id", ids)
    : { data: [], error: null };
  if (projectError) throw new Error("Could not load report projects.");
  const revisionIds = (projects ?? []).flatMap(project => project.published_revision_id ? [project.published_revision_id] : []);
  const { data: revisions, error: revisionError } = revisionIds.length
    ? await client.from("project_revisions").select("id,title").in("id", revisionIds)
    : { data: [], error: null };
  if (revisionError) throw new Error("Could not load report projects.");
  const projectMap = new Map((projects ?? []).map(project => [project.id, project]));
  const titles = new Map((revisions ?? []).map(revision => [revision.id, revision.title]));
  return { items: rows.map(row => {
    const project = projectMap.get(row.project_id);
    return { id: row.id, projectId: row.project_id, reason: row.reason, details: row.details,
      status: row.status, createdAt: row.created_at, resolvedAt: row.resolved_at,
      projectTitle: project?.published_revision_id ? titles.get(project.published_revision_id) ?? "Project" : "Project",
      publicHref: project?.publication_state === "published" ? `/projects/${project.slug}` : null };
  }), total, page, totalPages: Math.ceil(total / ADMIN_PAGE_SIZE), status: filter };
}

export async function getAdminPublishedProjects(client: SupabaseClient, page: number, search: string) {
  const base = () => {
    let query = client.from("public_project_content").select("id,slug,title,category_name,published_at");
    if (search) query = query.ilike("title", `%${search}%`);
    return query;
  };
  let countQuery = client.from("public_project_content").select("id", { count: "exact", head: true });
  if (search) countQuery = countQuery.ilike("title", `%${search}%`);
  const { count, error: countError } = await countQuery;
  if (countError) throw new Error("Could not load published projects.");
  const total = count ?? 0;
  const { data, error } = await base().order("published_at", { ascending: false }).order("id", { ascending: true })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (error) throw new Error("Could not load published projects.");
  return { items: data ?? [], total, page, totalPages: Math.ceil(total / ADMIN_PAGE_SIZE), search };
}
