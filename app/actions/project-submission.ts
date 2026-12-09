"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { isUuid, type DraftErrors } from "@/lib/validation/project-draft";

type SubmissionErrors = DraftErrors & { author_byline?: string; originality?: string; media?: string };
type SubmitResult = { ok: true; submittedAt: string } | {
  ok: false; message: string; errors?: SubmissionErrors; conflict?: boolean;
};

export async function submitProjectRevision(projectId: string, revisionId: string, authorByline: string, originalityAttested: boolean): Promise<SubmitResult> {
  const validByline = typeof authorByline === "string" && authorByline.trim().length >= 1 && authorByline.trim().length <= 80;
  if (!isUuid(projectId) || !isUuid(revisionId) || !validByline || originalityAttested !== true) {
    return { ok: false, message: "Complete the author preference and originality confirmation.",
      errors: { ...(!validByline ? { author_byline: "Choose a public author name of 1–80 characters." } : {}),
        ...(!originalityAttested ? { originality: "Confirm originality and credit." } : {}) } };
  }
  const session = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await session.auth.getUser();
  if (authError || !user) return { ok: false, message: "Your session expired. Sign in again before submitting." };
  const { data: profile, error: profileError } = await session.from("profiles")
    .select("role,account_status").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "student" || profile.account_status !== "active") {
    return { ok: false, message: "An active student account is required." };
  }
  const { data: owned, error: ownerError } = await session.from("projects")
    .select("id").eq("id", projectId).eq("owner_id", user.id).maybeSingle();
  if (ownerError || !owned) return { ok: false, message: "Draft unavailable." };
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return { ok: false, message: "Submission is temporarily unavailable. Please try again later." };
  const admin = createClient(getSupabasePublicConfig().url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await admin.rpc("archive_submit_project_revision", {
    p_project_id: projectId, p_revision_id: revisionId, p_actor_id: user.id,
    p_author_byline: authorByline.trim(), p_originality_attested: true,
  });
  if (error || !data || typeof data !== "object") {
    return { ok: false, message: "Submission did not complete. Please retry after checking your connection." };
  }
  const result = data as Record<string, unknown>;
  if (result.ok === true && typeof result.submitted_at === "string") {
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/projects/${projectId}`);
    revalidatePath(`/dashboard/projects/${projectId}/preview`);
    return { ok: true, submittedAt: result.submitted_at };
  }
  if (result.code === "validation") return {
    ok: false, message: "Check the submission requirements below. Your draft is still private.",
    errors: result.errors && typeof result.errors === "object" ? result.errors as SubmissionErrors : {},
  };
  if (result.code === "already_submitted" || result.code === "in_review") {
    return { ok: false, message: "This version is already in review. Open project status to see its submission.", conflict: true };
  }
  return { ok: false, message: "Draft unavailable or no longer editable." };
}
