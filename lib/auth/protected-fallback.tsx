import "server-only";
import { notFound, redirect } from "next/navigation";
import { UnavailablePage } from "@/components/layout/UnavailablePage";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminAccess } from "./admin";
import { adminLoginHref } from "./return-path";
import { getCurrentViewer } from "./viewer";

export async function ProtectedFallback({ path, title, admin = false, projectId }: { path: string; title: string; admin?: boolean; projectId?: string }) {
  if (admin) {
    // Admin areas use only the separate admin session.
    const access = await getAdminAccess();
    if (access.kind === "guest") redirect(adminLoginHref(path));
    if (access.kind !== "admin") notFound();
  } else if (!(await getCurrentViewer()).signedIn) {
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  if (projectId) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(projectId)) notFound();
    const client = await createSupabaseServerClient();
    const { data: claims, error: authError } = await client.auth.getClaims();
    if (authError || !claims?.claims?.sub) redirect(`/login?next=${encodeURIComponent(path)}`);
    const { data, error } = await client.from("projects").select("id")
      .eq("id", projectId).eq("owner_id", claims.claims.sub).maybeSingle();
    if (error || !data) notFound();
  }
  return <UnavailablePage title={title} description="This area is being prepared. No project or account changes can be made here yet." homeHref={admin ? "/admin/reviews" : "/dashboard"} homeLabel={admin ? "Review queue" : "Dashboard"} />;
}
