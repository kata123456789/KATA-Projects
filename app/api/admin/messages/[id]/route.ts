import { revalidatePath } from "next/cache";
import { getAdminAccess } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/media/origin";
import { validUuid } from "@/lib/validation/report";

const headers = { "Cache-Control": "private, no-store" };
type Params = { params: Promise<{ id: string }> };

async function authorize(request: Request, params: Params["params"]) {
  if (!isSameOriginRequest(request)) return { ok: false as const, response: Response.json({ error: "Cross-origin requests are not allowed." }, { status: 403, headers }) };
  const access = await getAdminAccess();
  if (access.kind !== "admin") return { ok: false as const, response: Response.json({ error: "Administrator access required." }, { status: access.kind === "guest" ? 401 : 403, headers }) };
  const id = (await params).id;
  if (!validUuid(id)) return { ok: false as const, response: Response.json({ error: "Message not found." }, { status: 404, headers }) };
  return { ok: true as const, access, id };
}

function mapError(error: { code?: string }) {
  if (error.code === "40001") return Response.json({ error: "This message was already updated. Refresh the list." }, { status: 409, headers });
  if (error.code === "P0002") return Response.json({ error: "Message not found. It may have been deleted." }, { status: 404, headers });
  if (error.code === "42501") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
  return Response.json({ error: "The change could not be saved." }, { status: 500, headers });
}

/** Mark a message handled, or reopen it. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await authorize(request, params);
  if (!auth.ok) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Choose a status." }, { status: 400, headers }); }
  const status = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>).status : null;
  if (status !== "open" && status !== "handled") return Response.json({ error: "Choose a status." }, { status: 400, headers });
  const { error } = await auth.access.client.rpc("set_contact_message_status", { target_message: auth.id, new_status: status });
  if (error) return mapError(error);
  revalidatePath("/admin/messages");
  return Response.json({ ok: true }, { headers });
}

/** Permanently delete a message (spam, or the sender asked for their data to be removed). */
export async function DELETE(request: Request, { params }: Params) {
  const auth = await authorize(request, params);
  if (!auth.ok) return auth.response;
  const { error } = await auth.access.client.rpc("delete_contact_message", { target_message: auth.id });
  if (error) return mapError(error);
  revalidatePath("/admin/messages");
  return Response.json({ ok: true }, { headers });
}
