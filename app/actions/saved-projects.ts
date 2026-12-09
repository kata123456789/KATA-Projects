"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function toggleSavedProject(projectId: string, save: boolean): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(projectId) || typeof save !== "boolean") {
    throw new Error("Invalid project request.");
  }
  const supabase = await createSupabaseServerClient();
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  if (authError || !claims?.claims?.sub) throw new Error("Log in to save projects.");
  const userId = claims.claims.sub;
  // Independent checks: run together to save a database round trip.
  const [{ data: profile, error: profileError }, { data: project, error: projectError }] = await Promise.all([
    supabase.from("profiles").select("account_status").eq("id", userId).maybeSingle(),
    supabase.from("public_project_content").select("id").eq("id", projectId).maybeSingle(),
  ]);
  if (profileError || profile?.account_status !== "active") throw new Error("This account is unavailable.");
  if (projectError || !project) throw new Error("This project is no longer public.");
  const result = save
    ? await supabase.from("saved_projects").upsert({ user_id: userId, project_id: projectId }, { onConflict: "user_id,project_id", ignoreDuplicates: true })
    : await supabase.from("saved_projects").delete().eq("user_id", userId).eq("project_id", projectId);
  if (result.error) throw new Error("Could not update saved projects.");
}
