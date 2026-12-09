import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminCategory = {
  id: string; name: string; slug: string; description: string | null;
  displayOrder: number; isActive: boolean; projectCount: number;
};

export async function getAdminCategories(client: SupabaseClient): Promise<AdminCategory[]> {
  const { data, error } = await client.rpc("admin_category_counts");
  if (error) throw new Error("Could not load categories.");
  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id), name: String(row.name), slug: String(row.slug),
    description: typeof row.description === "string" ? row.description : null,
    displayOrder: Number(row.display_order), isActive: row.is_active === true,
    projectCount: Number(row.project_count),
  }));
}
