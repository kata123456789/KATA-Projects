import { getAdminAccess } from "@/lib/auth/admin";
import { getAdminReports, parseAdminPage } from "@/lib/data/admin-moderation";

const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: Request) {
  const access = await getAdminAccess();
  if (access.kind !== "admin") return Response.json({ error: "Administrator access required." }, { status: access.kind === "guest" ? 401 : 403, headers });
  const url = new URL(request.url);
  const data = await getAdminReports(access.client, parseAdminPage(url.searchParams.get("page")), url.searchParams.get("status") ?? "open");
  return Response.json(data, { headers });
}
