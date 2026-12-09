import { getAdminAccess } from "@/lib/auth/admin";
import { getAdminPublishedProjects, parseAdminPage, parseAdminSearch } from "@/lib/data/admin-moderation";

const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: Request) {
  const access = await getAdminAccess();
  if (access.kind !== "admin") return Response.json({ error: "Administrator access required." }, { status: access.kind === "guest" ? 401 : 403, headers });
  const url = new URL(request.url);
  const data = await getAdminPublishedProjects(access.client, parseAdminPage(url.searchParams.get("page")), parseAdminSearch(url.searchParams.get("q")));
  return Response.json(data, { headers });
}
