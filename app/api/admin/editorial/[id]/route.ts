import { getAdminAccess } from "@/lib/auth/admin";
import { revalidateEditorial } from "@/lib/editorial/revalidate";
import { isSameOriginRequest } from "@/lib/media/origin";
import { editorialCoverTag, purgeCdnTags } from "@/lib/media/cdn";
import { isEditorialKind } from "@/lib/validation/editorial";

const headers = { "Cache-Control": "private, no-store" };
type Params = { params: Promise<{ id: string }> };

/** Permanently delete a post and its cover image. Administrators only; audited by trigger. */
export async function DELETE(request: Request, { params }: Params) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin changes are not allowed." }, { status: 403, headers });
  const access = await getAdminAccess();
  if (access.kind === "guest") return Response.json({ error: "Sign in to manage posts." }, { status: 401, headers });
  if (access.kind !== "admin") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Post was not found." }, { status: 404, headers });
  const { data, error } = await access.client.from("editorial_posts").delete().eq("id", id).select("kind,cover_image_key").maybeSingle();
  if (error) return Response.json({ error: "Post could not be deleted. Try again." }, { status: 500, headers });
  if (!data) return Response.json({ error: "Post was not found." }, { status: 404, headers });
  if (data.cover_image_key) await access.client.storage.from("editorial-media").remove([data.cover_image_key]);
  await purgeCdnTags([editorialCoverTag(id)]);
  if (isEditorialKind(data.kind)) revalidateEditorial(data.kind);
  return Response.json({ ok: true }, { headers });
}
