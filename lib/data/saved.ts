import "server-only";
import { getCurrentStudentId } from "@/lib/auth/viewer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicProjectCardsByIds, type PublicProjectCard } from "./public";

const PAGE_SIZE = 12;

export type SavedProjectPage = {
  items: PublicProjectCard[];
  page: number;
  total: number;
  totalPages: number;
};

export function parseSavedPage(value: unknown): number {
  if (typeof value !== "string" || !/^[1-9]\d{0,5}$/.test(value)) return 1;
  return Number(value);
}

export async function getSavedPublicProjects(userId: string, page: number): Promise<SavedProjectPage> {
  const client = await createSupabaseServerClient();
  // Ownership and current publication are also enforced by saved_projects RLS.
  const { data, error, count } = await client.from("saved_projects")
    .select("project_id", { count: "exact" })
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("project_id", { ascending: true })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error("Could not load saved projects.");
  const ids = (data ?? []).map(row => row.project_id);
  // A bookmark is never a content permission: only public DTO rows and media are returned.
  const items = await getPublicProjectCardsByIds(ids);
  const total = count ?? 0;
  return { items, page, total, totalPages: Math.ceil(total / PAGE_SIZE) };
}

/**
 * Which of these project ids the signed-in student has bookmarked. Guests and
 * empty lists skip the query. RLS still scopes rows to the session's own user.
 */
export async function getSavedIdsAmong(projectIds: readonly string[]): Promise<string[]> {
  if (!projectIds.length) return [];
  const userId = await getCurrentStudentId();
  if (!userId) return [];
  const client = await createSupabaseServerClient();
  const { data, error } = await client.from("saved_projects")
    .select("project_id")
    .eq("user_id", userId)
    .in("project_id", [...new Set(projectIds)]);
  if (error) throw new Error("Could not load saved projects.");
  return (data ?? []).map(row => row.project_id as string);
}
