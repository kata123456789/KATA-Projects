import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { adminSessionCookieOptions } from "@/lib/supabase/admin-cookie";

// Students and administrators hold separate sessions (separate cookies) and use
// separate route areas. This proxy is an early redirect only: every admin page,
// admin API route and student action still authorizes on the server and in RLS.
const ADMIN_LOGIN = "/admin/login";
const isAdminLogin = (path: string) => path === ADMIN_LOGIN || path.startsWith(`${ADMIN_LOGIN}/`);
const isAdminArea = (path: string) => path === "/admin" || path.startsWith("/admin/");
const isAdminApi = (path: string) => path.startsWith("/api/admin/");
const isStudentArea = (path: string) => path === "/dashboard" || path.startsWith("/dashboard/") || path === "/settings";
// Review previews and draft post covers load files with the admin session.
const usesAdminSession = (path: string) => isAdminArea(path) || isAdminApi(path) || path.startsWith("/api/media/") || path.startsWith("/api/editorial/");
const usesStudentSession = (path: string) => !isAdminArea(path) && !isAdminApi(path);

function loginRedirect(request: NextRequest, loginPath: string) {
  const login = new URL(loginPath, request.url);
  login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // Belt and braces with the matcher: public media must stay cookie-free.
  if (path.startsWith("/api/media/public/")) return NextResponse.next();
  if (path === "/admin" || path === "/admin/") return NextResponse.redirect(new URL("/admin/reviews", request.url));

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    if (isAdminArea(path) && !isAdminLogin(path)) return loginRedirect(request, ADMIN_LOGIN);
    if (isStudentArea(path)) return loginRedirect(request, "/login");
    return NextResponse.next({ request });
  }

  // Both clients write refreshed cookies here; they are applied to whichever
  // response is returned so neither session's refresh is lost.
  const pendingCookies: { name: string; value: string; options: CookieOptions }[] = [];
  const pendingHeaders: Record<string, string> = {};
  const { url, publishableKey } = getSupabasePublicConfig();
  const sessionClient = (cookieOptions?: CookieOptions & { name: string }) => createServerClient(url, publishableKey, {
    ...(cookieOptions ? { cookieOptions } : {}),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        pendingCookies.push(...cookiesToSet);
        Object.assign(pendingHeaders, headers);
      },
    },
  });
  const finish = (response: NextResponse) => {
    pendingCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    Object.entries(pendingHeaders).forEach(([key, value]) => response.headers.set(key, value));
    return response;
  };

  if (usesAdminSession(path)) {
    const admin = sessionClient(adminSessionCookieOptions());
    const { data, error } = await admin.auth.getClaims();
    const adminId = error ? null : data?.claims?.sub ?? null;
    if (isAdminArea(path) && !isAdminLogin(path)) {
      if (!adminId) return finish(loginRedirect(request, ADMIN_LOGIN));
      const { data: profile, error: profileError } = await admin.from("profiles")
        .select("role,account_status").eq("id", adminId).maybeSingle();
      if (profileError || profile?.role !== "admin" || profile.account_status !== "active") {
        return finish(new NextResponse("Access restricted", {
          status: 403,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        }));
      }
    }
  }

  if (usesStudentSession(path)) {
    const student = sessionClient();
    const { data, error } = await student.auth.getClaims();
    const studentId = error ? null : data?.claims?.sub ?? null;
    if (isStudentArea(path)) {
      if (!studentId) return finish(loginRedirect(request, "/login"));
      const { data: profile } = await student.from("profiles").select("role").eq("id", studentId).maybeSingle();
      if (profile?.role === "admin") {
        // An admin account must never use the student area. End that student-cookie
        // session (local scope only, leaving the admin portal session intact).
        await student.auth.signOut({ scope: "local" });
        return finish(loginRedirect(request, "/login"));
      }
    }
  }

  return finish(NextResponse.next({ request }));
}

export const config = {
  // Public media is excluded so its responses never carry refreshed session cookies
  // (a Set-Cookie would make them uncacheable) and CDN hits skip the proxy entirely.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/media/public/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
