import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const BATCH_SIZE = 200;
const REVISION_BATCH_SIZE = 500;
export const DASHBOARD_PAGE_SIZE = 12;

export type RevisionStatus = "draft" | "pending_review" | "changes_requested" | "approved" | "rejected";
export type PublicationState = "not_published" | "published" | "unpublished";
export type DashboardFilter = "all" | "drafts" | "in-review" | "published";

type ProjectRow = { id: string; slug: string; publication_state: PublicationState; published_revision_id: string | null; updated_at: string };
type RevisionRow = { id: string; project_id: string; revision_no: number; status: RevisionStatus; title: string; category_id: string | null; project_year: number | null; updated_at: string };

export type DashboardProject = ProjectRow & {
  title: string;
  categoryName: string | null;
  projectYear: number | null;
  latestStatus: RevisionStatus | null;
  latestRevisionId: string | null;
  updatedAt: string;
  /** The latest revision's accepted cover image, served to its owner through `/api/media/[id]`. */
  cover?: { url: string; alt: string | null } | null;
};

export type DashboardData = {
  items: DashboardProject[];
  total: number;
  published: number;
  pendingReview: number;
  drafts: number;
  filteredTotal: number;
  page: number;
  totalPages: number;
  filter: DashboardFilter;
};

export function parseDashboardPage(value: unknown): number {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

export function parseDashboardFilter(value: unknown): DashboardFilter {
  return value === "drafts" || value === "in-review" || value === "published" ? value : "all";
}

export function selectDashboardProjects(projects: ProjectRow[], revisions: RevisionRow[], categoryNames: Map<string, string>): DashboardProject[] {
  const latest = new Map<string, RevisionRow>();
  const byId = new Map(revisions.map(revision => [revision.id, revision]));
  for (const revision of revisions) {
    const previous = latest.get(revision.project_id);
    if (!previous || revision.revision_no > previous.revision_no) latest.set(revision.project_id, revision);
  }
  return projects.map(project => {
    const revision = latest.get(project.id);
    const published = project.published_revision_id ? byId.get(project.published_revision_id) : undefined;
    const categoryId = revision?.category_id ?? published?.category_id;
    return {
      ...project,
      title: revision?.title.trim() || "Untitled draft",
      categoryName: categoryId ? categoryNames.get(categoryId) ?? null : null,
      projectYear: revision?.project_year ?? published?.project_year ?? null,
      latestStatus: revision?.status ?? null,
      latestRevisionId: revision?.id ?? null,
      updatedAt: revision && revision.updated_at > project.updated_at ? revision.updated_at : project.updated_at,
    };
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
}

export function dashboardStatus(project: DashboardProject): { publication: string; revision: string | null } {
  const published = project.publication_state === "published" && !!project.published_revision_id;
  const revisionLabels: Record<RevisionStatus, string> = {
    draft: "Draft", pending_review: "In Review", changes_requested: "Changes Requested",
    approved: "Approved", rejected: "Rejected",
  };
  const revision = project.latestStatus ? revisionLabels[project.latestStatus] : "Draft";
  if (published) return {
    publication: "Published",
    revision: project.latestRevisionId !== project.published_revision_id ? `Update: ${revision}` : null,
  };
  if (project.publication_state === "unpublished") return { publication: "Unpublished", revision: `Revision: ${revision}` };
  return { publication: "Not published", revision };
}

export function dashboardActions(project: DashboardProject): { label: string; href: string }[] {
  const root = `/dashboard/projects/${project.id}`;
  const publicAction = project.publication_state === "published" && project.published_revision_id
    ? [{ label: "View Public Page", href: `/projects/${project.slug}` }] : [];
  // The status page holds Withdraw and Delete, so every card links to it.
  const statusAction = { label: "View Status", href: root };
  if (project.latestStatus === "draft" || !project.latestStatus) return [
    { label: "Continue Editing", href: `${root}/edit` }, ...publicAction, statusAction,
  ];
  if (project.latestStatus === "pending_review") return [
    { label: "View Submitted Version", href: `${root}/preview` }, ...publicAction, statusAction,
  ];
  if (project.latestStatus === "changes_requested" || project.latestStatus === "rejected") return [
    { label: "Read Feedback", href: root },
    { label: "Create Revision", href: `${root}/edit` },
    ...publicAction,
  ];
  if (publicAction.length) return [...publicAction, { label: "Create Update", href: `${root}/edit` }, statusAction];
  return [statusAction];
}

export function pageDashboardProjects(all: DashboardProject[], filter: DashboardFilter, page: number): DashboardData {
  const filtered = all.filter(project => filter === "all"
    || filter === "drafts" && project.latestStatus === "draft"
    || filter === "in-review" && project.latestStatus === "pending_review"
    || filter === "published" && project.publication_state === "published" && !!project.published_revision_id);
  const totalPages = Math.ceil(filtered.length / DASHBOARD_PAGE_SIZE);
  const currentPage = Math.min(Math.max(page, 1), Math.max(totalPages, 1));
  return {
    items: filtered.slice((currentPage - 1) * DASHBOARD_PAGE_SIZE, currentPage * DASHBOARD_PAGE_SIZE),
    total: all.length,
    published: all.filter(project => project.publication_state === "published" && !!project.published_revision_id).length,
    pendingReview: all.filter(project => project.latestStatus === "pending_review").length,
    drafts: all.filter(project => project.latestStatus === "draft").length,
    filteredTotal: filtered.length,
    page: currentPage,
    totalPages,
    filter,
  };
}

export async function getDashboardProjects(ownerId: string, filter: DashboardFilter, page: number): Promise<DashboardData> {
  const client = await createSupabaseServerClient();
  const projects: ProjectRow[] = [];
  for (let offset = 0;; offset += BATCH_SIZE) {
    const { data, error } = await client.from("projects")
      .select("id,slug,publication_state,published_revision_id,updated_at")
      .eq("owner_id", ownerId)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, offset + BATCH_SIZE - 1);
    if (error) throw new Error("Could not load your projects.");
    projects.push(...(data ?? []) as ProjectRow[]);
    if (!data || data.length < BATCH_SIZE) break;
  }
  if (!projects.length) return pageDashboardProjects([], filter, page);

  const ids = projects.map(project => project.id);
  const revisions: RevisionRow[] = [];
  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    const batch = ids.slice(start, start + BATCH_SIZE);
    for (let offset = 0;; offset += REVISION_BATCH_SIZE) {
      const { data, error } = await client.from("project_revisions")
        .select("id,project_id,revision_no,status,title,category_id,project_year,updated_at")
        .in("project_id", batch)
        .order("project_id", { ascending: true })
        .order("revision_no", { ascending: true })
        .range(offset, offset + REVISION_BATCH_SIZE - 1);
      if (error) throw new Error("Could not load your project revisions.");
      revisions.push(...(data ?? []) as RevisionRow[]);
      if (!data || data.length < REVISION_BATCH_SIZE) break;
    }
  }
  const categoryIds = [...new Set(revisions.map(revision => revision.category_id).filter((id): id is string => !!id))];
  const categoryNames = new Map<string, string>();
  if (categoryIds.length) {
    const { data, error } = await client.from("categories").select("id,name").in("id", categoryIds);
    if (error) throw new Error("Could not load project categories.");
    for (const category of data ?? []) categoryNames.set(category.id, category.name);
  }
  const paged = pageDashboardProjects(selectDashboardProjects(projects, revisions, categoryNames), filter, page);
  return { ...paged, items: await withCovers(client, paged.items) };
}

/** Adds each listed project's cover. Only the current page (at most 12) is looked up; a failure leaves the fallback tile. */
async function withCovers(client: Awaited<ReturnType<typeof createSupabaseServerClient>>, items: DashboardProject[]): Promise<DashboardProject[]> {
  const revisionIds = items.map(item => item.latestRevisionId).filter((id): id is string => !!id);
  if (!revisionIds.length) return items;
  const { data, error } = await client.from("project_media")
    .select("id,revision_id,alt_text")
    .in("revision_id", revisionIds)
    .eq("is_cover", true).eq("media_type", "image").eq("validation_status", "accepted");
  if (error || !data) return items;
  const covers = new Map(data.map(row => [row.revision_id, { url: `/api/media/${encodeURIComponent(row.id)}`, alt: row.alt_text }]));
  return items.map(item => ({ ...item, cover: item.latestRevisionId ? covers.get(item.latestRevisionId) ?? null : null }));
}
