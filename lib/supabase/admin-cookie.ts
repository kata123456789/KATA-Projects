/**
 * Administrators use their own Supabase session, stored under a separate,
 * HTTP-only cookie. It never shares tokens with the student session cookie,
 * so signing in or out of one does not affect the other. No browser client
 * reads this cookie, so it is HTTP-only and same-site strict.
 */
export const ADMIN_SESSION_COOKIE = "zsa-admin-auth";

export function adminSessionCookieOptions() {
  return {
    name: ADMIN_SESSION_COOKIE,
    path: "/",
    sameSite: "strict" as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  };
}
