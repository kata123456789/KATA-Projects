import "server-only";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminSessionClient } from "@/lib/supabase/admin-session";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { canMutateDraftMedia, canReadMedia, mediaObjectKey, MEDIA_BUCKET, SIGNED_MEDIA_EXPIRY_SECONDS, type MediaActor, type MediaContext } from "./policy";
import { validateMediaFile, type ValidatedMedia } from "./validation";

export class MediaAccessError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

export type MediaRecord = {
  id: string;
  revision_id: string;
  media_type: "image" | "report_pdf";
  storage_key: string;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  validation_status: "pending" | "accepted" | "blocked";
  alt_text: string | null;
  is_cover: boolean;
  sort_order: number;
};

export type SafeMediaRecord = Omit<MediaRecord, "storage_key">;
const mediaColumns = "id, revision_id, media_type, storage_key, original_filename, mime_type, size_bytes, validation_status, alt_text, is_cover, sort_order";
function safeMedia(media: MediaRecord): SafeMediaRecord {
  const { storage_key: _key, ...safe } = media;
  void _key;
  return safe;
}

export function mediaAdminClient(): SupabaseClient {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("Private media storage is not configured.");
  return createClient(getSupabasePublicConfig().url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function sessionActor(admin: SupabaseClient, session: SupabaseClient, role: "student" | "admin"): Promise<MediaActor | null> {
  const { data: { user }, error } = await session.auth.getUser();
  if (error || !user) return null;
  const { data: profile, error: profileError } = await admin.from("profiles")
    .select("role, account_status").eq("id", user.id).maybeSingle();
  // A failed lookup is a server fault (for example a wrong SUPABASE_SECRET_KEY), not
  // a signed-out visitor: say so instead of telling a signed-in student to sign in.
  if (profileError) {
    console.error("[media] profile lookup failed", profileError.code ?? "", profileError.message);
    throw new MediaAccessError("Media is temporarily unavailable. Please try again later.", 503);
  }
  // Each cookie only carries its own kind of account: student sessions never act
  // as admins, and the admin session never acts as a student.
  if (!profile || profile.role !== role) return null;
  return { id: user.id, role: profile.role, accountStatus: profile.account_status };
}

/** Uploads, edits and deletes: the student session only. */
async function currentActor(admin: SupabaseClient): Promise<MediaActor | null> {
  return sessionActor(admin, await createSupabaseServerClient(), "student");
}

/** Reads: an admin session (for review inspection) or else the student session. */
async function currentReadActor(admin: SupabaseClient): Promise<MediaActor | null> {
  return await sessionActor(admin, await createAdminSessionClient(), "admin") ?? currentActor(admin);
}

function requireUuid(value: string): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new MediaAccessError("Invalid media identifier.", 400);
  }
}

async function revisionContext(admin: SupabaseClient, revisionId: string): Promise<MediaContext> {
  requireUuid(revisionId);
  const { data: revision, error: revisionError } = await admin.from("project_revisions")
    .select("id, project_id, status").eq("id", revisionId).maybeSingle();
  if (revisionError || !revision) throw new MediaAccessError("Media was not found.", 404);
  const { data: project, error: projectError } = await admin.from("projects")
    .select("id, owner_id, publication_state, published_revision_id, deleted_at")
    .eq("id", revision.project_id).maybeSingle();
  if (projectError || !project) throw new MediaAccessError("Media was not found.", 404);
  return {
    ownerId: project.owner_id, projectId: project.id, revisionId: revision.id,
    revisionStatus: revision.status, publicationState: project.publication_state,
    publishedRevisionId: project.published_revision_id, deleted: Boolean(project.deleted_at),
  };
}

async function mediaWithContext(admin: SupabaseClient, mediaId: string): Promise<{ media: MediaRecord; context: MediaContext }> {
  requireUuid(mediaId);
  // One round trip: the media row with its revision and owning project embedded (via the
  // revision's project_id FK, not the published-revision pointer), instead of three sequential reads.
  const { data, error } = await admin.from("project_media")
    .select(`${mediaColumns}, project_revisions!inner(id, project_id, status, projects!project_revisions_project_id_fkey(id, owner_id, publication_state, published_revision_id, deleted_at))`)
    .eq("id", mediaId).maybeSingle();
  if (error || !data) throw new MediaAccessError("Media was not found.", 404);
  const { project_revisions: revision, ...media } = data as unknown as MediaRecord & {
    project_revisions: { id: string; project_id: string; status: MediaContext["revisionStatus"]; projects: { id: string; owner_id: string; publication_state: MediaContext["publicationState"]; published_revision_id: string | null; deleted_at: string | null } | null } | null;
  };
  const project = revision?.projects;
  if (!revision || !project) throw new MediaAccessError("Media was not found.", 404);
  const context: MediaContext = {
    ownerId: project.owner_id, projectId: project.id, revisionId: revision.id,
    revisionStatus: revision.status, publicationState: project.publication_state,
    publishedRevisionId: project.published_revision_id, validationStatus: media.validation_status,
    deleted: Boolean(project.deleted_at),
  };
  return { media, context };
}

export async function authorizeMediaUpload(revisionId: string): Promise<{ actor: MediaActor; context: MediaContext; admin: SupabaseClient }> {
  const admin = mediaAdminClient();
  const actor = await currentActor(admin);
  if (!actor) throw new MediaAccessError("Sign in to upload media.", 401);
  const context = await revisionContext(admin, revisionId);
  if (!canMutateDraftMedia(actor, context)) throw new MediaAccessError("Draft was not found or cannot be edited.", 404);
  return { actor, context, admin };
}

export async function persistMediaMetadata(
  admin: SupabaseClient, context: MediaContext, key: string, mediaId: string, file: ValidatedMedia, sortOrder = 0,
): Promise<MediaRecord> {
  const { data, error } = await admin.from("project_media").insert({
    id: mediaId, revision_id: context.revisionId, media_type: file.mediaType,
    storage_key: key, original_filename: file.originalFilename, mime_type: file.mimeType,
    size_bytes: file.bytes.length, validation_status: file.validationStatus,
    sort_order: file.mediaType === "image" ? sortOrder : 0,
  }).select(mediaColumns).single();
  if (error || !data) throw new MediaAccessError("Draft media limit or state changed. Please retry.", 409);
  return data as MediaRecord;
}

export async function listDraftMedia(revisionId: string): Promise<SafeMediaRecord[]> {
  const { admin } = await authorizeMediaUpload(revisionId);
  const { data, error } = await admin.from("project_media").select(mediaColumns)
    .eq("revision_id", revisionId).order("sort_order", { ascending: true }).order("created_at", { ascending: true });
  if (error) throw new MediaAccessError("Could not load draft media.", 500);
  return ((data ?? []) as MediaRecord[]).map(safeMedia);
}

export async function uploadDraftMedia(revisionId: string, file: File, replaceMediaId?: string): Promise<SafeMediaRecord> {
  const { actor, context, admin } = await authorizeMediaUpload(revisionId);
  const checked = await validateMediaFile(file);
  let oldMedia: MediaRecord | null = null;
  if (replaceMediaId) {
    const found = await mediaWithContext(admin, replaceMediaId);
    if (found.context.revisionId !== revisionId || !canMutateDraftMedia(actor, found.context)
      || found.media.media_type !== checked.mediaType) throw new MediaAccessError("Media was not found or cannot be replaced.", 404);
    oldMedia = found.media;
  }
  const { count, error: countError } = await admin.from("project_media")
    .select("id", { count: "exact", head: true })
    .eq("revision_id", revisionId).eq("media_type", checked.mediaType);
  if (countError) throw new MediaAccessError("Could not check media limits.", 500);
  if (!oldMedia && (count ?? 0) >= (checked.mediaType === "image" ? 6 : 1)) {
    throw new MediaAccessError("Media limit reached for this draft.", 409);
  }
  const mediaId = randomUUID();
  const key = mediaObjectKey(actor.id, context.projectId, context.revisionId, mediaId, checked.extension);
  const { error: uploadError } = await admin.storage.from(MEDIA_BUCKET).upload(key, checked.bytes, {
    contentType: checked.mimeType, upsert: false, cacheControl: "60",
  });
  if (uploadError) throw new MediaAccessError("Upload failed. Please retry.", 500);
  try {
    if (oldMedia) {
      const { data: oldKey, error: replaceError } = await admin.rpc("archive_replace_draft_media", {
        p_revision_id: revisionId, p_replace_id: oldMedia.id, p_new_id: mediaId,
        p_storage_key: key, p_original_filename: checked.originalFilename,
        p_mime_type: checked.mimeType, p_size_bytes: checked.bytes.length,
        p_validation_status: checked.validationStatus,
      });
      if (replaceError || typeof oldKey !== "string") throw new MediaAccessError("Draft changed during replacement. Please retry.", 409);
      const { data, error } = await admin.from("project_media").select(mediaColumns).eq("id", mediaId).single();
      if (error || !data) throw new MediaAccessError("Replacement saved but could not be loaded. Refresh the page.", 500);
      // Once committed the old key is unreferenced. A failed cleanup is private and
      // requires the orphan reconciliation job documented for launch.
      await admin.storage.from(MEDIA_BUCKET).remove([oldKey]);
      return safeMedia(data as MediaRecord);
    }
    return safeMedia(await persistMediaMetadata(admin, context, key, mediaId, checked, count ?? 0));
  } catch (error) {
    // A failed RPC leaves the staged object unregistered. If the RPC committed,
    // this removal could break the new record, so first check whether it exists.
    const { data: committed } = await admin.from("project_media").select("id").eq("id", mediaId).maybeSingle();
    if (!committed) await admin.storage.from(MEDIA_BUCKET).remove([key]);
    throw error;
  }
}

export async function updateDraftMedia(revisionId: string, action: "cover" | "order" | "alt", mediaId: string | null, altText?: string, order?: string[]): Promise<SafeMediaRecord[]> {
  const { admin } = await authorizeMediaUpload(revisionId);
  if (mediaId !== null) requireUuid(mediaId);
  if (action === "alt" && (typeof altText !== "string" || altText.trim().length > 200)) throw new MediaAccessError("Description must be 200 characters or fewer.", 400);
  if (action === "order" && (!Array.isArray(order) || order.length > 6 || new Set(order).size !== order.length || order.some(id => !/^[0-9a-f-]{36}$/i.test(id)))) {
    throw new MediaAccessError("Invalid image order.", 400);
  }
  const { error } = await admin.rpc("archive_update_draft_media", {
    p_revision_id: revisionId, p_action: action, p_media_id: mediaId,
    p_alt_text: altText?.trim() || null, p_order: order ?? null,
  });
  if (error) throw new MediaAccessError("Draft media changed. Refresh and retry.", 409);
  return listDraftMedia(revisionId);
}

export async function deleteDraftMedia(mediaId: string): Promise<void> {
  const admin = mediaAdminClient();
  const actor = await currentActor(admin);
  if (!actor) throw new MediaAccessError("Sign in to manage media.", 401);
  const { media, context } = await mediaWithContext(admin, mediaId);
  if (!canMutateDraftMedia(actor, context)) throw new MediaAccessError("Media was not found or cannot be edited.", 404);
  // The database trigger rechecks draft status and serializes with submission.
  const { error } = await admin.from("project_media").delete().eq("id", mediaId);
  if (error) throw new MediaAccessError("Draft state changed. Please retry.", 409);
  // A failed removal leaves an unreferenced private object, never public media.
  const { error: removeError } = await admin.storage.from(MEDIA_BUCKET).remove([media.storage_key]);
  if (removeError) throw new MediaAccessError("Metadata removed; storage cleanup is required.", 500);
}

export async function authorizeMediaRead(mediaId: string): Promise<{ media: MediaRecord; admin: SupabaseClient; isPublic: boolean }> {
  const admin = mediaAdminClient();
  const { media, context } = await mediaWithContext(admin, mediaId);
  // Media of the currently published, approved revision is readable by anyone,
  // so skip the two session lookups (Auth network calls) on the public path.
  if (canReadMedia(null, context)) return { media, admin, isPublic: true };
  const actor = await currentReadActor(admin);
  if (!canReadMedia(actor, context)) throw new MediaAccessError("Media was not found.", 404);
  return { media, admin, isPublic: false };
}

/**
 * In-process cache of *public* media only (approved, currently published revisions). Repeat
 * views skip the authorization read and the storage download. Drafts and review files are
 * never cached. Accepted trade-off (owner decision, 9 December 2026): media that stops being
 * public can still be served for up to PUBLIC_MEDIA_CACHE_TTL_MS by a server instance that
 * did not handle the change; the instance that handles an unpublish/approval/category change
 * clears its cache at once (forgetPublicMediaCache).
 */
export const PUBLIC_MEDIA_CACHE_TTL_MS = 60_000;
const PUBLIC_MEDIA_CACHE_MAX_BYTES = 64 * 1024 * 1024;
const PUBLIC_MEDIA_CACHE_MAX_ITEM_BYTES = 8 * 1024 * 1024;
type CachedMedia = { body: Uint8Array<ArrayBuffer>; media: MediaRecord; expiresAt: number };
const publicMediaCache = new Map<string, CachedMedia>();
let publicMediaCacheBytes = 0;

function dropCached(mediaId: string): void {
  const entry = publicMediaCache.get(mediaId);
  if (!entry) return;
  publicMediaCache.delete(mediaId);
  publicMediaCacheBytes -= entry.body.byteLength;
}

function readCached(mediaId: string, now: number): CachedMedia | null {
  const entry = publicMediaCache.get(mediaId);
  if (!entry) return null;
  if (entry.expiresAt <= now) { dropCached(mediaId); return null; }
  // Re-insert to mark as most recently used (Map keeps insertion order).
  publicMediaCache.delete(mediaId);
  publicMediaCache.set(mediaId, entry);
  return entry;
}

function storeCached(mediaId: string, body: Uint8Array<ArrayBuffer>, media: MediaRecord, now: number): void {
  if (body.byteLength > PUBLIC_MEDIA_CACHE_MAX_ITEM_BYTES) return;
  dropCached(mediaId);
  publicMediaCache.set(mediaId, { body, media, expiresAt: now + PUBLIC_MEDIA_CACHE_TTL_MS });
  publicMediaCacheBytes += body.byteLength;
  for (const oldest of publicMediaCache.keys()) {
    if (publicMediaCacheBytes <= PUBLIC_MEDIA_CACHE_MAX_BYTES) break;
    dropCached(oldest);
  }
}

/** Call after any change that can make public media non-public on this instance. */
export function forgetPublicMediaCache(): void {
  publicMediaCache.clear();
  publicMediaCacheBytes = 0;
}

export async function downloadAuthorizedMedia(mediaId: string): Promise<{ body: Uint8Array<ArrayBuffer>; media: MediaRecord; isPublic: boolean }> {
  requireUuid(mediaId);
  const now = Date.now();
  const cached = readCached(mediaId, now);
  if (cached) return { body: cached.body, media: cached.media, isPublic: true };
  const { media, admin, isPublic } = await authorizeMediaRead(mediaId);
  const { data, error } = await admin.storage.from(MEDIA_BUCKET).download(media.storage_key);
  if (error || !data) throw new MediaAccessError("Media is temporarily unavailable.", 503);
  const body = new Uint8Array(await data.arrayBuffer());
  if (isPublic) storeCached(mediaId, body, media, now);
  return { body, media, isPublic };
}

// For future private editor/review previews. Do not expose this URL in public
// DTOs: its path contains the private object key. Previously issued links remain
// usable until their 60-second expiry after unpublication or status changes.
export async function createSignedMediaAccess(mediaId: string): Promise<{ url: string; expiresIn: number }> {
  const admin = mediaAdminClient();
  const actor = await currentReadActor(admin);
  if (!actor) throw new MediaAccessError("Sign in to view this media.", 401);
  const { media, context } = await mediaWithContext(admin, mediaId);
  if (!canReadMedia(actor, context)) throw new MediaAccessError("Media was not found.", 404);
  const { data, error } = await admin.storage.from(MEDIA_BUCKET)
    .createSignedUrl(media.storage_key, SIGNED_MEDIA_EXPIRY_SECONDS);
  if (error || !data) throw new MediaAccessError("Media is temporarily unavailable.", 503);
  return { url: data.signedUrl, expiresIn: SIGNED_MEDIA_EXPIRY_SECONDS };
}

// Only a future trusted scanner integration may call this with its verified
// result. No route accepts a client-supplied validation status.
export async function recordPdfScanResult(mediaId: string, verdict: "clean" | "blocked"): Promise<void> {
  const admin = mediaAdminClient();
  const { media, context } = await mediaWithContext(admin, mediaId);
  if (media.media_type !== "report_pdf" || context.revisionStatus !== "draft" || media.validation_status !== "pending") {
    throw new MediaAccessError("PDF is not awaiting validation.", 409);
  }
  const { error } = await admin.from("project_media").update({
    validation_status: verdict === "clean" ? "accepted" : "blocked",
  }).eq("id", mediaId).eq("validation_status", "pending");
  if (error) throw new MediaAccessError("PDF validation state changed.", 409);
}
