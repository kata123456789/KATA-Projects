import { getAdminAccess } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { editorialCoverTag, publicCacheHeaders } from "@/lib/media/cdn";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

const notFound = () => Response.json({ error: "Image was not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });

/**
 * Streams a post's cover. The public client can read only published posts and
 * their objects (RLS + storage policy); an administrator's session can also read
 * drafts for preview. Storage keys are never sent to the browser.
 */
export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound();
  let client;
  try {
    const access = await getAdminAccess();
    client = access.kind === "admin" ? access.client : await createSupabaseServerClient();
  } catch {
    client = await createSupabaseServerClient();
  }
  const { data: post, error } = await client.from("editorial_posts").select("cover_image_key,is_published").eq("id", id).maybeSingle();
  if (error || !post?.cover_image_key) return notFound();
  const { data: file, error: fileError } = await client.storage.from("editorial-media").download(post.cover_image_key);
  if (fileError || !file) return notFound();
  const extension = post.cover_image_key.split(".").pop();
  const contentType = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
  return new Response(new Uint8Array(await file.arrayBuffer()), {
    headers: {
      "Content-Type": contentType,
      "Content-Security-Policy": "sandbox",
      "X-Content-Type-Options": "nosniff",
      // Published covers are cached by the CDN (purged by tag when the post or its
      // cover changes); drafts never. The same URL serves a replaced cover, so the
      // browser keeps it only briefly.
      ...(post.is_published ? publicCacheHeaders([editorialCoverTag(id)]) : { "Cache-Control": "private, no-store" }),
    },
  });
}
