import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** The student-facing session. Administrators use a separate session and portal. */
export type Viewer = { signedIn: boolean };

/**
 * Resolved once per request: the layout, page and helpers all share one claims
 * check and one profile read instead of repeating them. The user id stays on the
 * server; only `signedIn` is handed to components.
 */
const resolveViewer = cache(async (): Promise<{ signedIn: boolean; userId: string | null }> => {
  // The header depends on the incoming request, even in builds made without
  // local Supabase credentials. Do not prerender a guest state for every user.
  await connection();
  const guest = { signedIn: false, userId: null };
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return guest;

  const supabase = await createSupabaseServerClient();
  const { data: claims, error } = await supabase.auth.getClaims();
  if (error || !claims?.claims?.sub) return guest;

  // Role is read from the server profile, never user-supplied metadata. An admin
  // account in the student cookie (e.g. a session from before the portal split)
  // is treated as a guest; proxy.ts clears it on student routes.
  const { data: profile } = await supabase.from("profiles").select("role, account_status").eq("id", claims.claims.sub).maybeSingle();
  if (profile?.account_status !== "active" || profile.role !== "student") return guest;
  return { signedIn: true, userId: claims.claims.sub };
});

export async function getCurrentViewer(): Promise<Viewer> {
  return { signedIn: (await resolveViewer()).signedIn };
}

/** The active student's id for server-side reads, or null for guests. */
export async function getCurrentStudentId(): Promise<string | null> {
  return (await resolveViewer()).userId;
}
