"use server";

import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { isUuid } from "@/lib/validation/project-draft";
import { MEDIA_BUCKET, mediaObjectKey } from "@/lib/media/policy";

type StartResult = { ok: true; revisionId: string } | { ok: false; message: string; conflict?: boolean };

export async function startUpdatedRevision(projectId: string): Promise<StartResult> {
  if (!isUuid(projectId)) return { ok: false, message: "Project unavailable." };
  const session = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await session.auth.getUser();
  if (authError || !user) return { ok: false, message: "Sign in again to revise this project." };
  const { data: profile, error: profileError } = await session.from("profiles")
    .select("role,account_status").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "student" || profile.account_status !== "active") {
    return { ok: false, message: "An active student account is required." };
  }
  const { data: project, error: projectError } = await session.from("projects")
    .select("id,publication_state").eq("id", projectId).eq("owner_id", user.id).maybeSingle();
  if (projectError || !project) return { ok: false, message: "Project unavailable." };
  if (project.publication_state === "unpublished") return {
    ok: false, message: "This project is unpublished. Contact the archive team before preparing another version.",
  };

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return { ok: false, message: "Version creation is temporarily unavailable." };
  const admin = createClient(getSupabasePublicConfig().url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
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
