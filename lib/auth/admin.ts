import "server-only";
import { createAdminSessionClient } from "@/lib/supabase/admin-session";

/**
 * Administrator access is read only from the separate admin session cookie.
 * A student session (even one belonging to an admin account) never grants it.
 */
export async function getAdminAccess() {
  const client = await createAdminSessionClient();
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError || !user) return { kind: "guest" as const, client };

  // Read the current database role; user metadata and stale role claims are not authority.
  const { data: profile, error: profileError } = await client.from("profiles")
    .select("role,account_status").eq("id", user.id).maybeSingle();
  if (profileError) throw new Error("Could not verify administrator access.");
  if (profile?.role !== "admin" || profile.account_status !== "active") {
    return { kind: "forbidden" as const, client };
  }
  return { kind: "admin" as const, client, email: user.email ?? "" };
}
