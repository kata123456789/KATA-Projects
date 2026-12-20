import { revalidatePath } from "next/cache";
import { forgetPublicMediaCache } from "@/lib/media/server";
import { projectMediaTag, purgeCdnTags } from "@/lib/media/cdn";
import { getAdminAccess } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/media/origin";
import { parseAdminReason, validUuid } from "@/lib/validation/report";

const headers = { "Cache-Control": "private, no-store" };
type Params = { params: Promise<{ id: string }> };
export async function POST(request: Request, { params }: Params) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin changes are not allowed." }, { status: 403, headers });
  const access = await getAdminAccess();
  if (access.kind !== "admin") return Response.json({ error: "Administrator access required." }, { status: access.kind === "guest" ? 401 : 403, headers });
  const id = (await params).id;
  if (!validUuid(id)) return Response.json({ error: "Project not found." }, { status: 404, headers });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Enter a reason." }, { status: 400, headers }); }
  const reason = parseAdminReason(body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>).reason : null);
  if (!reason) return Response.json({ error: "Enter a specific reason of 10–2000 characters." }, { status: 400, headers });
  const { error } = await access.client.rpc("unpublish_project", { target_project: id, unpublish_reason: reason });
  if (error?.code === "40001") return Response.json({ error: "This project is no longer published. Refresh the list." }, { status: 409, headers });
  if (error?.code === "42501") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
  if (error) return Response.json({ error: "Project could not be unpublished." }, { status: 500, headers });
  forgetPublicMediaCache();
  await purgeCdnTags([projectMediaTag(id)]);
  revalidatePath("/"); revalidatePath("/discover"); revalidatePath("/categories");
  revalidatePath("/categories/[slug]", "page"); revalidatePath("/projects/[slug]", "page");
  revalidatePath("/dashboard/saved"); revalidatePath("/admin/projects"); revalidatePath("/admin/reports");
  return Response.json({ ok: true }, { headers });
}
