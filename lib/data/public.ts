import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { publicMediaUrl } from "@/lib/media/public-url";
import { isValidProjectSlug, PUBLIC_PAGE_SIZE, type PublicProjectFilters } from "./public-input";

export type PublicCategory = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  iconName: string | null;
  projectCount: number;
};

export type PublicMedia = {
  id: string;
  url: string;
  type: "image" | "report_pdf";
  mimeType: string;
  alt: string | null;
  isCover: boolean;
};

export type PublicProjectCard = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: { slug: string; name: string };
  projectYear: number;
  authorByline: string | null;
  publishedAt: string;
  cover: PublicMedia | null;
};

export type PublicProjectDetail = PublicProjectCard & {
  sections: {
    problemStatement: string;
    objectives: string;
    methodology: string;
    results: string;
    conclusion: string;
    references: string | null;
  };
  tags: string[];
  media: PublicMedia[];
};

export type PublicProjectPage = {
  items: PublicProjectCard[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

type ContentRow = {
  id: string; slug: string; revision_id: string; title: string; summary: string;
  category_slug: string; category_name: string; project_year: number;
  author_byline: string | null; published_at: string;
  problem_statement: string; objectives: string; methodology: string;
  results: string; conclusion: string; references_text: string | null;
  tags: string[];
};

type MediaRow = {
  id: string; revision_id: string; media_type: "image" | "report_pdf";
  mime_type: string; alt_text: string | null; is_cover: boolean; sort_order: number;
};

const CARD_COLUMNS = "id,slug,revision_id,title,summary,category_slug,category_name,project_year,author_byline,published_at";
const DETAIL_COLUMNS = `${CARD_COLUMNS},problem_statement,objectives,methodology,results,conclusion,references_text,tags`;

function checked<T>(data: T, error: { message: string } | null): T {
  if (error) throw new Error(`Public archive query failed: ${error.message}`);
  return data;
}

function toMedia(row: MediaRow): PublicMedia {
  return {
    id: row.id,
    url: publicMediaUrl(row.id),
    type: row.media_type,
    mimeType: row.mime_type,
    alt: row.alt_text,
    isCover: row.is_cover,
  };
}

function toCard(row: ContentRow, cover: PublicMedia | null): PublicProjectCard {
  return {
    id: row.id, slug: row.slug, title: row.title, summary: row.summary,
    category: { slug: row.category_slug, name: row.category_name },
    projectYear: row.project_year, authorByline: row.author_byline,
    publishedAt: row.published_at, cover,
  };
}

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** First image per approved revision: the designated cover, else the first gallery image. */
async function coversFor(client: ServerClient, revisionIds: string[]): Promise<Map<string, PublicMedia>> {
  const covers = new Map<string, PublicMedia>();
  if (!revisionIds.length) return covers;
  const { data, error } = await client.from("public_project_media")
    .select("id,revision_id,media_type,mime_type,alt_text,is_cover,sort_order")
    .in("revision_id", revisionIds).eq("media_type", "image")
    .order("is_cover", { ascending: false }).order("sort_order", { ascending: true }).order("id", { ascending: true });
  for (const row of (checked(data, error) ?? []) as MediaRow[]) {
    if (!covers.has(row.revision_id)) covers.set(row.revision_id, toMedia(row));
  }
  return covers;
}

/** Resolve only currently approved, published content for a batch of project IDs. */
export async function getPublicProjectCardsByIds(ids: readonly string[]): Promise<PublicProjectCard[]> {
  if (!ids.length) return [];
  const client = await createSupabaseServerClient();
  const { data, error } = await client.from("public_project_content")
    .select(CARD_COLUMNS).in("id", [...new Set(ids)]);
  const rows = (checked(data, error) ?? []) as ContentRow[];
  if (!rows.length) return [];
  const covers = await coversFor(client, rows.map(row => row.revision_id));
  const cards = new Map(rows.map(row => [row.id, toCard(row, covers.get(row.revision_id) ?? null)]));
  return ids.flatMap(id => { const card = cards.get(id); return card ? [card] : []; });
}

// Categories and years are shared by the layout header, the page and its
// filters; cache() runs each lookup once per request instead of up to three times.
export const getActivePublicCategories = cache(async (): Promise<PublicCategory[]> => {
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("public_category_counts");
  const rows = checked(data, error) as Array<{
    id: string; slug: string; name: string; description: string | null;
    icon_name: string | null; project_count: number | string;
  }> | null;
  return (rows ?? []).map((row) => ({
    id: row.id, slug: row.slug, name: row.name, description: row.description,
    iconName: row.icon_name, projectCount: Number(row.project_count),
  }));
});

export const getPublicProjectYears = cache(async (): Promise<Array<{ year: number; projectCount: number }>> => {
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("public_project_year_counts");
  const rows = checked(data, error) as Array<{ project_year: number; project_count: number | string }> | null;
  return (rows ?? []).map(row => ({ year: row.project_year, projectCount: Number(row.project_count) }));
});

export async function getPublicProjects(filters: PublicProjectFilters): Promise<PublicProjectPage> {
  const client = await createSupabaseServerClient();
  let categories = filters.categories;
  if (categories.length) {
    const known = new Set((await getActivePublicCategories()).map((category) => category.slug));
    categories = categories.filter((slug) => known.has(slug));
  }

  // Both builders share the same filter methods; this keeps the two queries identical.
  type Filterable = {
    textSearch(column: string, query: string, options: object): Filterable;
    in(column: string, values: readonly (string | number)[]): Filterable;
  };
  const filtered = <Q,>(builder: Q): Q => {
    let next = builder as unknown as Filterable;
    if (filters.q) next = next.textSearch("search_document", filters.q, { type: "websearch", config: "english" });
    if (categories.length) next = next.in("category_slug", categories);
    if (filters.years.length) next = next.in("project_year", filters.years);
    return next as unknown as Q;
  };
  const empty = (total: number) => ({
    items: [], page: filters.page, pageSize: PUBLIC_PAGE_SIZE, total, totalPages: Math.ceil(total / PUBLIC_PAGE_SIZE),
  });

  // One round trip returns the page and its exact total together.
  let query = filtered(client.from("public_project_content").select(CARD_COLUMNS, { count: "exact" }));
  if (filters.sort === "oldest") query = query.order("published_at", { ascending: true }).order("id", { ascending: true });
  else if (filters.sort === "title-asc") query = query.order("title", { ascending: true }).order("id", { ascending: true });
  else query = query.order("published_at", { ascending: false }).order("id", { ascending: true });
  const first = (filters.page - 1) * PUBLIC_PAGE_SIZE;
  const { data, error, count } = await query.range(first, first + PUBLIC_PAGE_SIZE - 1);

  if (error?.code === "PGRST103") {
    // A page past the end: report the real total so the UI can offer a way back.
    const head = await filtered(client.from("public_project_content").select("id", { count: "exact", head: true }));
    checked(head.data, head.error);
    return empty(head.count ?? 0);
  }
  const rows = (checked(data, error) ?? []) as ContentRow[];
  const total = count ?? 0;
  if (!rows.length) return empty(total);

  const covers = await coversFor(client, rows.map((row) => row.revision_id));
  return {
    items: rows.map((row) => toCard(row, covers.get(row.revision_id) ?? null)),
    page: filters.page, pageSize: PUBLIC_PAGE_SIZE, total, totalPages: Math.ceil(total / PUBLIC_PAGE_SIZE),
  };
}

export const getPublicProjectBySlug = cache(async (slug: string): Promise<PublicProjectDetail | null> => {
  if (!isValidProjectSlug(slug)) return null;
  const client = await createSupabaseServerClient();
  const { data, error } = await client.from("public_project_content")
    .select(DETAIL_COLUMNS).eq("slug", slug).maybeSingle();
  const row = checked(data, error) as ContentRow | null;
  if (!row) return null;

  const mediaResult = await client.from("public_project_media")
    .select("id,revision_id,media_type,mime_type,alt_text,is_cover,sort_order")
    .eq("revision_id", row.revision_id)
    .order("is_cover", { ascending: false }).order("sort_order", { ascending: true }).order("id", { ascending: true });
  const media = ((checked(mediaResult.data, mediaResult.error) ?? []) as MediaRow[]).map(toMedia);
  const cover = media.find((item) => item.type === "image" && item.isCover) ?? null;
  return {
    ...toCard(row, cover),
    sections: {
      problemStatement: row.problem_statement, objectives: row.objectives,
      methodology: row.methodology, results: row.results,
      conclusion: row.conclusion, references: row.references_text,
    },
    tags: row.tags,
    media,
  };
});
