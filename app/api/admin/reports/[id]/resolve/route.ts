import { revalidatePath } from "next/cache";
import { getAdminAccess } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/media/origin";
import { validUuid } from "@/lib/validation/report";

const headers = { "Cache-Control": "private, no-store" };
type Params = { params: Promise<{ id: string }> };
export async function POST(request: Request, { params }: Params) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin decisions are not allowed." }, { status: 403, headers });
  const access = await getAdminAccess();
  if (access.kind !== "admin") return Response.json({ error: "Administrator access required." }, { status: access.kind === "guest" ? 401 : 403, headers });
  const id = (await params).id;
  if (!validUuid(id)) return Response.json({ error: "Report not found." }, { status: 404, headers });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Choose a decision." }, { status: 400, headers }); }
  const decision = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>).decision : null;
  if (decision !== "resolved" && decision !== "dismissed") return Response.json({ error: "Choose Resolve or Dismiss." }, { status: 400, headers });
  const { error } = await access.client.rpc("decide_report", { target_report: id, decision });
  if (error?.code === "40001") return Response.json({ error: "This report was already decided. Refresh the list." }, { status: 409, headers });
  if (error?.code === "42501") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
  if (error) return Response.json({ error: "Decision could not be saved." }, { status: 500, headers });
  revalidatePath("/admin/reports");
  return Response.json({ ok: true }, { headers });
}
