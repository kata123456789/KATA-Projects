import "server-only";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { MEDIA_BUCKET } from "./policy";
import { mediaAdminClient } from "./server";
import type { PublicImageWidth } from "./public-url";

export type PublicMediaFile = {
  body: Uint8Array<ArrayBuffer>;
  contentType: string;
  filename: string;
  disposition: "inline" | "attachment";
  mediaId: string;
  projectId: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESIZED_WEBP_QUALITY = 80;

/** Anonymous client with no cookies: it sees exactly what a signed-out visitor sees. */
function anonymousClient() {
  const { url, publishableKey } = getSupabasePublicConfig();
  return createClient(url, publishableKey, { auth: { autoRefreshToken: false, persistSession: false } });
}

/**
 * Load one public media file, resized when `width` is given (images only).
 *
 * Visibility comes only from the `public_project_media` view, read as an anonymous
 * visitor, which is the same rule the public pages use: the approved revision that
 * `projects.published_revision_id` points to, with accepted media. Nothing here
 * depends on the request's cookies, so the response is safe for a shared CDN cache.
 * Returns null when the file is not public (or not found).
 */
export async function loadPublicMedia(mediaId: string, width: PublicImageWidth | null): Promise<PublicMediaFile | null> {
  if (!UUID.test(mediaId)) return null;
  const { data: visible, error: visibleError } = await anonymousClient().from("public_project_media")
    .select("id, media_type, mime_type").eq("id", mediaId).maybeSingle();
  if (visibleError) throw new Error("Public media lookup failed.");
  if (!visible) return null;
  if (width !== null && visible.media_type !== "image") return null;

  const admin = mediaAdminClient();
  const { data: row, error: rowError } = await admin.from("project_media")
    .select("storage_key, project_revisions!inner(project_id)").eq("id", mediaId).maybeSingle();
  if (rowError) throw new Error("Public media lookup failed.");
  const projectId = (row?.project_revisions as unknown as { project_id: string } | null)?.project_id;
  if (!row?.storage_key || !projectId) return null;

  const { data: file, error: downloadError } = await admin.storage.from(MEDIA_BUCKET).download(row.storage_key);
  if (downloadError || !file) throw new Error("Public media download failed.");
  const original = new Uint8Array(await file.arrayBuffer());

  if (visible.media_type === "report_pdf") {
    return { body: original, contentType: "application/pdf", filename: `${mediaId}.pdf`, disposition: "attachment", mediaId, projectId };
  }
  if (width === null) {
    const extension = visible.mime_type.split("/")[1] ?? "img";
    return { body: original, contentType: visible.mime_type, filename: `${mediaId}.${extension}`, disposition: "inline", mediaId, projectId };
  }
  // Uploads were already validated, re-encoded and stripped of metadata; this only scales down.
  const resized = await sharp(original, { limitInputPixels: 50_000_000, failOn: "error" })
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: RESIZED_WEBP_QUALITY })
    .toBuffer();
  return {
    body: new Uint8Array(resized), contentType: "image/webp",
    filename: `${mediaId}-${width}.webp`, disposition: "inline", mediaId, projectId,
  };
}
