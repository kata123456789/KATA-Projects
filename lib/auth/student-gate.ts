import "server-only";
import type { createSupabaseServerClient } from "@/lib/supabase/server";

type StudentClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** Why a freshly established student-cookie session was refused, or null when it may stay. */
export type StudentGateRefusal = "admin" | "unavailable";

/**
 * Every way into the student session (password, Google) passes this gate. Role and
 * status come from the server profile, never user metadata. A refused session is
 * ended here: inactive accounts fully, admin accounts in local scope only so the
 * separate admin-portal session is untouched.
 */
export async function admitStudentSession(supabase: StudentClient, userId: string): Promise<StudentGateRefusal | null> {
  const { data: profile } = await supabase.from("profiles").select("role,account_status").eq("id", userId).maybeSingle();
  if (profile?.account_status !== "active") {
    await supabase.auth.signOut();
    return "unavailable";
  }
  if (profile.role === "admin") {
    await supabase.auth.signOut({ scope: "local" });
    return "admin";
  }
  return null;
}
