"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isUuid, parseProjectDraft, submissionErrors, type DraftErrors, type ProjectDraft } from "@/lib/validation/project-draft";

type ActionFailure = { ok: false; message: string; errors?: DraftErrors; conflict?: boolean };
type CreateResult = ActionFailure | { ok: true; projectId: string };
type SaveResult = ActionFailure | { ok: true; updatedAt: string };

async function activeStudent() {
  const client = await createSupabaseServerClient();
  const { data: claims, error } = await client.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (error || !userId) return null;
  const { data: profile, error: profileError } = await client.from("profiles")
    .select("role,account_status").eq("id", userId).maybeSingle();
  if (profileError || profile?.account_status !== "active" || profile.role !== "student") return null;
  return { client, userId };
}

export async function createProjectDraft(requestKey: string): Promise<CreateResult> {
  if (!isUuid(requestKey)) return { ok: false, message: "Could not start this draft. Try again." };
  const identity = await activeStudent();
  if (!identity) return { ok: false, message: "Sign in with an active student account to create a project." };
  const { client, userId } = identity;
  const slug = `draft-${requestKey.toLowerCase()}`;
  const { data: foundProject, error: lookupError } = await client.from("projects")
    .select("id").eq("slug", slug).eq("owner_id", userId).maybeSingle();
  let project = foundProject;
  if (lookupError) return { ok: false, message: "Could not check for an existing draft. Try again." };
  if (!project) {
    const inserted = await client.from("projects").insert({ owner_id: userId, slug }).select("id").single();
    if (inserted.error) {
      // A previous request may have committed while its response was lost.
      const existing = await client.from("projects").select("id")
        .eq("slug", slug).eq("owner_id", userId).maybeSingle();
      if (existing.error || !existing.data) return { ok: false, message: "Could not create the draft. Try again." };
      project = existing.data;
    } else project = inserted.data;
  }
  if (!project) return { ok: false, message: "Could not create the draft. Try again." };
  const { data: revision, error: revisionError } = await client.from("project_revisions")
    .select("id,status").eq("project_id", project.id).eq("revision_no", 1).maybeSingle();
  if (revisionError) return { ok: false, message: "Could not prepare the draft. Try again." };
  if (!revision) {
    const inserted = await client.from("project_revisions").insert({ project_id: project.id, revision_no: 1 });
    if (inserted.error) {
      const retry = await client.from("project_revisions").select("id")
        .eq("project_id", project.id).eq("revision_no", 1).maybeSingle();
      if (retry.error || !retry.data) return { ok: false, message: "Could not prepare the draft. Try again." };
    }
  }
  revalidatePath("/dashboard");
  return { ok: true, projectId: project.id };
}

export async function saveProjectDraft(projectId: string, revisionId: string, expectedUpdatedAt: string, raw: ProjectDraft): Promise<SaveResult> {
  if (!isUuid(projectId) || !isUuid(revisionId) || typeof expectedUpdatedAt !== "string" || !expectedUpdatedAt) {
    return { ok: false, message: "Invalid draft request." };
  }
  const parsed = parseProjectDraft(raw);
  if (!parsed.data) return { ok: false, message: "Check the highlighted fields. Your changes are still here.", errors: parsed.errors };
  const identity = await activeStudent();
  if (!identity) return { ok: false, message: "Your session is unavailable. Sign in again; your text is still on this page." };
  const { client, userId } = identity;
  const { data: project, error: projectError } = await client.from("projects")
    .select("id").eq("id", projectId).eq("owner_id", userId).maybeSingle();
  if (projectError || !project) return { ok: false, message: "Draft unavailable." };
  const { data: revision, error: revisionError } = await client.from("project_revisions")
    .select("id,updated_at").eq("id", revisionId).eq("project_id", projectId).eq("status", "draft").maybeSingle();
  if (revisionError || !revision) return { ok: false, message: "This version can no longer be edited." };
  if (revision.updated_at !== expectedUpdatedAt) return { ok: false, message: "A newer save exists. Copy your changes before reloading this page.", conflict: true };
  const { data: draft } = parsed;
  if (draft.category_id) {
    const { data: category, error } = await client.from("categories")
      .select("id").eq("id", draft.category_id).eq("is_active", true).maybeSingle();
    if (error || !category) return { ok: false, message: "Check the highlighted fields. Your changes are still here.", errors: { category_id: "Choose an active category." } };
  }
  const { data: saved, error: saveError } = await client.from("project_revisions").update({
    title: draft.title, category_id: draft.category_id || null,
    project_year: draft.project_year ? Number(draft.project_year) : null,
    summary: draft.summary, problem_statement: draft.problem_statement,
    objectives: draft.objectives, methodology: draft.methodology, results: draft.results,
    conclusion: draft.conclusion, references_text: draft.references_text || null, tags: draft.tags,
  }).eq("id", revisionId).eq("project_id", projectId).eq("status", "draft")
    .eq("updated_at", expectedUpdatedAt).select("updated_at").maybeSingle();
  if (saveError) return { ok: false, message: "Save failed. Your changes are still here; retry when connected." };
  if (!saved) return { ok: false, message: "A newer save or status change prevents this save. Copy your changes before reloading.", conflict: true };
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/projects/${projectId}/edit`);
  return { ok: true, updatedAt: saved.updated_at };
}

export async function checkDraftReadiness(projectId: string, revisionId: string, raw: ProjectDraft): Promise<ActionFailure | { ok: true; errors: DraftErrors }> {
  if (!isUuid(projectId) || !isUuid(revisionId)) return { ok: false, message: "Invalid draft request." };
  const parsed = parseProjectDraft(raw);
  if (!parsed.data) return { ok: true, errors: parsed.errors };
  const identity = await activeStudent();
  if (!identity) return { ok: false, message: "Sign in again to check this draft." };
  const { client, userId } = identity;
  const { data: project, error: projectError } = await client.from("projects")
    .select("id").eq("id", projectId).eq("owner_id", userId).maybeSingle();
  if (projectError || !project) return { ok: false, message: "Draft unavailable." };
  const { data: revision, error: revisionError } = await client.from("project_revisions")
    .select("id").eq("id", revisionId).eq("project_id", projectId).eq("status", "draft").maybeSingle();
  if (revisionError || !revision) return { ok: false, message: "This version can no longer be edited." };
  const { data: categories, error: categoryError } = await client.from("categories")
    .select("id").eq("is_active", true);
  if (categoryError) return { ok: false, message: "Could not check category availability. Try again." };
  return { ok: true, errors: submissionErrors(parsed.data, new Set((categories ?? []).map(category => category.id))) };
}
