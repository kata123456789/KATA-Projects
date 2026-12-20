"use server";

import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { isUuid } from "@/lib/validation/project-draft";
import { MEDIA_BUCKET, mediaObjectKey } from "@/lib/media/policy";
import { forgetPublicMediaCache } from "@/lib/media/server";
import { projectMediaTag, purgeCdnTags } from "@/lib/media/cdn";

type StartResult = { ok: true; revisionId: string } | { ok: false; message: string; conflict?: boolean };

type Student = { userId: string; admin: SupabaseClient };
type Session = Awaited<ReturnType<typeof createSupabaseServerClient>>;
type Owned = { student: Student; publicationState: "not_published" | "published" | "unpublished" };

/**
 * The signed-in active student's own, not deleted project (RLS hides everyone
 * else's), then a server-only client for the privileged steps. Each SQL routine
 * rechecks ownership and state inside its own transaction.
 */
async function ownedProject(projectId: string): Promise<Owned | { message: string }> {
  if (!isUuid(projectId)) return { message: "Project unavailable." };
  const session: Session = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await session.auth.getUser();
  if (authError || !user) return { message: "Sign in again to manage this project." };
  const { data: profile, error: profileError } = await session.from("profiles")
    .select("role,account_status").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "student" || profile.account_status !== "active") {
    return { message: "An active student account is required." };
  }
  const { data: project, error: projectError } = await session.from("projects")
    .select("id,publication_state").eq("id", projectId).eq("owner_id", user.id).maybeSingle();
  if (projectError || !project) return { message: "Project unavailable." };
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return { message: "Project changes are temporarily unavailable." };
  const admin = createClient(getSupabasePublicConfig().url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return { student: { userId: user.id, admin }, publicationState: project.publication_state };
}

export async function startUpdatedRevision(projectId: string): Promise<StartResult> {
  const owned = await ownedProject(projectId);
  if ("message" in owned) return { ok: false, message: owned.message };
  if (owned.publicationState === "unpublished") return {
    ok: false, message: "This project is unpublished. Contact the archive team before preparing another version.",
  };
  return prepareDraft(owned.student, projectId);
}

/** Returns the project's draft, copying the latest submitted version (and its files) into a new one if needed. */
async function prepareDraft({ userId, admin }: Student, projectId: string): Promise<StartResult> {
  const user = { id: userId };
  const { data: revisions, error: revisionError } = await admin.from("project_revisions")
    .select("id,status").eq("project_id", projectId)
    .order("revision_no", { ascending: false }).limit(1);
  if (revisionError || !revisions?.length) return { ok: false, message: "Project version unavailable." };
  const source = revisions[0];
  if (source.status === "draft") return { ok: true, revisionId: source.id };
  if (source.status === "pending_review") return {
    ok: false, message: "An update is already under review. Wait for a decision before revising again.", conflict: true,
  };
  if (!["approved", "changes_requested", "rejected"].includes(source.status)) {
    return { ok: false, message: "This version cannot be revised." };
  }
  const { data: media, error: mediaError } = await admin.from("project_media")
    .select("id,storage_key,mime_type,validation_status")
    .eq("revision_id", source.id);
  if (mediaError || !media || media.some(item => item.validation_status !== "accepted")) {
    return { ok: false, message: "Some files need attention before a new version can be created." };
  }

  const newRevisionId = randomUUID();
  const copies: { source_id: string; id: string; storage_key: string }[] = [];
  const stagedKeys: string[] = [];
  const bucket = admin.storage.from(MEDIA_BUCKET);
  for (const item of media) {
    const extension = item.mime_type === "image/jpeg" ? "jpg"
      : item.mime_type === "image/png" ? "png"
      : item.mime_type === "image/webp" ? "webp"
      : item.mime_type === "application/pdf" ? "pdf" : null;
    if (!extension) {
      if (stagedKeys.length) await bucket.remove(stagedKeys);
      return { ok: false, message: "An attachment has an unsupported format." };
    }
    const id = randomUUID();
    const key = mediaObjectKey(user.id, projectId, newRevisionId, id, extension);
    const { error } = await bucket.copy(item.storage_key, key);
    if (error) {
      if (stagedKeys.length) await bucket.remove(stagedKeys);
      return { ok: false, message: "Could not copy project files. No new version was created; please retry." };
    }
    stagedKeys.push(key);
    copies.push({ source_id: item.id, id, storage_key: key });
  }

  const { data, error } = await admin.rpc("archive_start_updated_revision", {
    p_project_id: projectId, p_actor_id: user.id, p_source_revision_id: source.id,
    p_new_revision_id: newRevisionId, p_copied_media: copies,
  });
  const result = data && typeof data === "object" ? data as Record<string, unknown> : null;
  // An HTTP error may arrive after the transaction committed. Keep copied
  // objects if the new revision exists, so its media never points at deleted data.
  const { data: committed, error: committedError } = await admin.from("project_revisions")
    .select("id").eq("id", newRevisionId).maybeSingle();
  if (!committedError && !committed && stagedKeys.length) await bucket.remove(stagedKeys);
  if (committed || (!error && result?.ok === true && typeof result.revision_id === "string")) {
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/projects/${projectId}`);
    revalidatePath(`/dashboard/projects/${projectId}/edit`);
    return { ok: true, revisionId: committed?.id ?? result!.revision_id as string };
  }
  if (result?.code === "in_review") return {
    ok: false, message: "An update is already under review. Wait for a decision before revising again.", conflict: true,
  };
  if (result?.code === "unpublished") return {
    ok: false, message: "This project is unpublished. Contact the archive team before preparing another version.", conflict: true,
  };
  if (result?.code === "changed") return {
    ok: false, message: "Project status changed. Refresh this page before starting another version.", conflict: true,
  };
  if (committedError) return { ok: false, message: "The request outcome is uncertain. Refresh project status before retrying." };
  return { ok: false, message: "Could not create the new version. Refresh and try again." };
}

type ActionResult = { ok: true } | { ok: false; message: string };
type WithdrawResult = { ok: true; revisionId: string | null; message?: string } | { ok: false; message: string };

function rpcResult(data: unknown): Record<string, unknown> | null {
  return data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : null;
}

function revalidatePublic(projectId: string) {
  forgetPublicMediaCache();
  revalidatePath("/"); revalidatePath("/discover"); revalidatePath("/categories");
  revalidatePath("/categories/[slug]", "page"); revalidatePath("/projects/[slug]", "page");
  revalidatePath("/dashboard/saved"); revalidatePath("/admin/projects");
  revalidatePath("/dashboard"); revalidatePath(`/dashboard/projects/${projectId}`);
}

/**
 * Takes the owner's published project out of the public archive and returns it
 * to a private draft, copied from the version that was public. Resubmitting it
 * goes through review again.
 */
export async function withdrawProject(projectId: string): Promise<WithdrawResult> {
  const owned = await ownedProject(projectId);
  if ("message" in owned) return { ok: false, message: owned.message };
  const { student } = owned;
  const { data, error } = await student.admin.rpc("archive_withdraw_project", {
    p_project_id: projectId, p_actor_id: student.userId,
  });
  const result = rpcResult(data);
  if (error || result?.ok !== true) {
    if (result?.code === "in_review") return { ok: false, message: "An update is under review. Wait for the decision before withdrawing this project." };
    if (result?.code === "unpublished") return { ok: false, message: "This project was unpublished by the archive team. Contact them about the next step." };
    return { ok: false, message: "Could not withdraw the project. Refresh project status and try again." };
  }
  // Public pages, saved feeds and cached files must stop showing it at once.
  await purgeCdnTags([projectMediaTag(projectId)]);
  revalidatePublic(projectId);
  const draft = await prepareDraft(student, projectId);
  if (!draft.ok) return {
    ok: true, revisionId: null,
    message: "The project is withdrawn and no longer public, but its draft could not be prepared. Use Create Updated Version to try again.",
  };
  revalidatePath(`/dashboard/projects/${projectId}/edit`);
  return { ok: true, revisionId: draft.revisionId };
}

/**
 * Deletes a project that is not public. A published project must be withdrawn
 * first. A never-submitted project is erased; one with review history keeps that
 * history privately for administrators and disappears from the student's view.
 */
export async function deleteProject(projectId: string): Promise<ActionResult> {
  const owned = await ownedProject(projectId);
  if ("message" in owned) return { ok: false, message: owned.message };
  const { student } = owned;
  if (owned.publicationState === "published") return { ok: false, message: "Withdraw this project from the archive before deleting it." };
  const { data, error } = await student.admin.rpc("archive_delete_project", {
    p_project_id: projectId, p_actor_id: student.userId,
  });
  const result = rpcResult(data);
  if (error || result?.ok !== true) {
    if (result?.code === "published") return { ok: false, message: "Withdraw this project from the archive before deleting it." };
    if (result?.code === "in_review") return { ok: false, message: "This project is under review. Wait for the decision before deleting it." };
    if (result?.code === "unpublished") return { ok: false, message: "This project was unpublished by the archive team. Contact them about the next step." };
    return { ok: false, message: "Could not delete the project. Refresh and try again." };
  }
  const keys = Array.isArray(result.storage_keys)
    ? result.storage_keys.filter((key): key is string => typeof key === "string") : [];
  if (keys.length) {
    // The rows are gone, so these private objects are unreferenced either way.
    const { error: removeError } = await student.admin.storage.from(MEDIA_BUCKET).remove(keys);
    if (removeError) console.error("Deleted project file cleanup failed", { projectId, count: keys.length });
  }
  revalidatePath("/dashboard"); revalidatePath("/dashboard/saved");
  return { ok: true };
}
