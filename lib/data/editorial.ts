import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { EditorialKind } from "@/lib/validation/editorial";
import { readingMinutes } from "@/lib/format/reading-time";

export type EditorialCard = {
  id: string;
  kind: EditorialKind;
  slug: string;
  title: string;
  summary: string;
  coverUrl: string | null;
  coverAlt: string;
  byline: string | null;
  organizer: string | null;
  deadline: string | null;
  eventStartsOn: string | null;
  eventEndsOn: string | null;
  publishedAt: string | null;
  /** Only set when the list was loaded with reading times (the blog feed). */
  readingMinutes?: number;
};

export type EditorialPost = EditorialCard & { body: string; externalUrl: string | null; updatedAt: string };

export type AdminEditorialPost = EditorialPost & { isPublished: boolean; hasCover: boolean };

export const EDITORIAL_PAGE_SIZE = 12;

const PUBLIC_COLUMNS = "id,kind,slug,title,summary,cover_image_key,cover_alt,byline,organizer,deadline,event_starts_on,event_ends_on,published_at,updated_at";
const DETAIL_COLUMNS = `${PUBLIC_COLUMNS},body,external_url`;

type Row = {
  id: string; kind: EditorialKind; slug: string; title: string; summary: string;
  cover_image_key: string | null; cover_alt: string | null; byline: string | null;
  organizer: string | null; deadline: string | null; event_starts_on: string | null;
  event_ends_on: string | null; published_at: string | null; updated_at: string;
  body?: string; external_url?: string | null; is_published?: boolean;
};

export function editorialPath(kind: EditorialKind, slug: string) {
  return `${kind === "opportunity" ? "/opportunities" : "/blog"}/${encodeURIComponent(slug)}`;
}

/** Cover images are streamed by our route; the storage key never reaches the page. */
function coverUrl(row: Row) {
  if (!row.cover_image_key) return null;
  return `/api/editorial/${encodeURIComponent(row.id)}/cover?v=${encodeURIComponent(new Date(row.updated_at).getTime().toString(36))}`;
}

function toCard(row: Row): EditorialCard {
  return {
    id: row.id, kind: row.kind, slug: row.slug, title: row.title, summary: row.summary,
    coverUrl: coverUrl(row), coverAlt: row.cover_alt ?? "", byline: row.byline,
    organizer: row.organizer, deadline: row.deadline, eventStartsOn: row.event_starts_on,
    eventEndsOn: row.event_ends_on, publishedAt: row.published_at,
  };
}

function toPost(row: Row): EditorialPost {
  return { ...toCard(row), body: row.body ?? "", externalUrl: row.external_url ?? null, updatedAt: row.updated_at };
}

export function parseEditorialPage(value: unknown) {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = typeof raw === "string" && /^\d{1,4}$/.test(raw) ? Number(raw) : 1;
  return page >= 1 ? page : 1;
}

export async function getPublishedEditorial(kind: EditorialKind, page = 1, pageSize = EDITORIAL_PAGE_SIZE, { withReadingTime = false } = {}) {
  const client = await createSupabaseServerClient();
  const from = (page - 1) * pageSize;
  // Bodies are read only to count words on the server; cards never carry them.
  const { data, error, count } = await client.from("editorial_posts")
    .select(withReadingTime ? `${PUBLIC_COLUMNS},body` : PUBLIC_COLUMNS, { count: "exact" })
    .eq("kind", kind).eq("is_published", true)
    .order("published_at", { ascending: false }).order("id", { ascending: true })
    .range(from, from + pageSize - 1);
  // PostgREST reports a page past the end as PGRST103; callers show a 404 for it.
  if (error?.code === "PGRST103") return { items: [] as EditorialCard[], page, pageSize, total: 0, totalPages: 1, outOfRange: true };
  if (error) throw new Error("Could not load posts.");
  const total = count ?? 0;
  return {
    outOfRange: page > 1 && !(data ?? []).length,
    items: ((data ?? []) as unknown as Row[]).map(row => withReadingTime ? { ...toCard(row), readingMinutes: readingMinutes(row.body ?? "") } : toCard(row)),
    page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Homepage rows fail soft: a missing table or outage hides the row rather than the page. */
export async function getLatestEditorial(kind: EditorialKind, limit = 8): Promise<EditorialCard[]> {
  try {
    return (await getPublishedEditorial(kind, 1, limit)).items;
  } catch {
    return [];
  }
}

export async function getPublishedEditorialBySlug(kind: EditorialKind, slug: string): Promise<EditorialPost | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  const client = await createSupabaseServerClient();
  const { data, error } = await client.from("editorial_posts").select(DETAIL_COLUMNS)
    .eq("kind", kind).eq("slug", slug).eq("is_published", true).maybeSingle();
  if (error) throw new Error("Could not load this post.");
  return data ? toPost(data as Row) : null;
}

// Admin reads use the separate admin session client passed in by the caller.

export async function getAdminEditorialList(client: SupabaseClient, kind: EditorialKind) {
  const { data, error } = await client.from("editorial_posts")
    .select(`${DETAIL_COLUMNS},is_published`).eq("kind", kind)
    .order("updated_at", { ascending: false }).limit(500);
  if (error) throw new Error("Could not load posts.");
  return ((data ?? []) as Row[]).map(toAdmin);
}

export async function getAdminEditorialPost(client: SupabaseClient, kind: EditorialKind, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await client.from("editorial_posts")
    .select(`${DETAIL_COLUMNS},is_published`).eq("kind", kind).eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this post.");
  return data ? toAdmin(data as Row) : null;
}

function toAdmin(row: Row): AdminEditorialPost {
  return { ...toPost(row), isPublished: row.is_published === true, hasCover: !!row.cover_image_key };
}
