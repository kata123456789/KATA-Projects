import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** The signed-in student's own display name for the workspace sidebar; empty when unset or unreadable. */
export const getStudentDisplayName = cache(async (userId: string): Promise<string> => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle();
  const name = (data as { display_name?: unknown } | null)?.display_name;
  return typeof name === "string" ? name.trim() : "";
});
