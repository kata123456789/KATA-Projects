import { randomUUID } from "node:crypto";
import { getAdminAccess } from "@/lib/auth/admin";
import { revalidateEditorial } from "@/lib/editorial/revalidate";
import { isSameOriginRequest } from "@/lib/media/origin";
import { MediaValidationError, validateMediaFile } from "@/lib/media/validation";
import { EDITORIAL_LIMITS, isEditorialKind } from "@/lib/validation/editorial";
import { editorialCoverTag, purgeCdnTags } from "@/lib/media/cdn";

export const runtime = "nodejs";
const BUCKET = "editorial-media";
const headers = { "Cache-Control": "private, no-store" };
type Params = { params: Promise<{ id: string }> };

async function authorize(request: Request, params: Params["params"]) {
  if (!isSameOriginRequest(request)) return { response: Response.json({ error: "Cross-origin changes are not allowed." }, { status: 403, headers }) };
  const access = await getAdminAccess();
  if (access.kind === "guest") return { response: Response.json({ error: "Sign in to manage posts." }, { status: 401, headers }) };
  if (access.kind !== "admin") return { response: Response.json({ error: "Administrator access required." }, { status: 403, headers }) };
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { response: Response.json({ error: "Post was not found." }, { status: 404, headers }) };
  const { data: post, error } = await access.client.from("editorial_posts").select("id,kind,cover_image_key").eq("id", id).maybeSingle();
  if (error) return { response: Response.json({ error: "Post could not be loaded." }, { status: 500, headers }) };
  if (!post || !isEditorialKind(post.kind)) return { response: Response.json({ error: "Post was not found." }, { status: 404, headers }) };
  return { access, post: post as { id: string; kind: "opportunity" | "blog_post"; cover_image_key: string | null } };
}

/** Replace the cover image. The file is validated, re-encoded and stripped of metadata. */
export async function POST(request: Request, { params }: Params) {
  const auth = await authorize(request, params);
  if ("response" in auth) return auth.response;
  const { access, post } = auth;
  let form: FormData;
  try { form = await request.formData(); } catch { return Response.json({ error: "Choose an image to upload." }, { status: 400, headers }); }
  const file = form.get("file");
  const alt = typeof form.get("alt") === "string" ? String(form.get("alt")).trim().replace(/\s+/g, " ") : "";
  if (!(file instanceof File)) return Response.json({ error: "Choose an image to upload." }, { status: 400, headers });
  if (!alt || alt.length > EDITORIAL_LIMITS.coverAlt) return Response.json({ error: `Describe the image in 1–${EDITORIAL_LIMITS.coverAlt} characters.` }, { status: 400, headers });
  let media;
  try {
    media = await validateMediaFile(file, { allowPdf: false });
  } catch (error) {
    if (error instanceof MediaValidationError) return Response.json({ error: error.message }, { status: error.status, headers });
    return Response.json({ error: "Image could not be processed." }, { status: 400, headers });
  }
  if (media.mediaType !== "image") return Response.json({ error: "Covers must be JPEG, PNG or WebP images." }, { status: 400, headers });

  const key = `posts/${randomUUID()}.${media.extension}`;
  const bucket = access.client.storage.from(BUCKET);
  const { error: uploadError } = await bucket.upload(key, media.bytes, { contentType: media.mimeType, upsert: false });
  if (uploadError) return Response.json({ error: "Image could not be stored. Try again." }, { status: 500, headers });
  const { error: updateError } = await access.client.from("editorial_posts").update({ cover_image_key: key, cover_alt: alt }).eq("id", post.id);
  if (updateError) {
    await bucket.remove([key]);
    return Response.json({ error: "Image could not be attached. Try again." }, { status: 500, headers });
  }
  // Best effort: an orphaned old object stays private unless a post points at it.
  if (post.cover_image_key) await bucket.remove([post.cover_image_key]);
  await purgeCdnTags([editorialCoverTag(post.id)]);
  revalidateEditorial(post.kind);
  return Response.json({ ok: true }, { headers });
}

export async function DELETE(request: Request, { params }: Params) {
  const auth = await authorize(request, params);
  if ("response" in auth) return auth.response;
  const { access, post } = auth;
  if (!post.cover_image_key) return Response.json({ ok: true }, { headers });
  const { error } = await access.client.from("editorial_posts").update({ cover_image_key: null, cover_alt: null }).eq("id", post.id);
  if (error) return Response.json({ error: "Image could not be removed. Try again." }, { status: 500, headers });
  await access.client.storage.from(BUCKET).remove([post.cover_image_key]);
  await purgeCdnTags([editorialCoverTag(post.id)]);
  revalidateEditorial(post.kind);
  return Response.json({ ok: true }, { headers });
}
