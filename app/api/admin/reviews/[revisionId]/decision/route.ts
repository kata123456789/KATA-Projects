import { revalidatePath } from "next/cache";
import { forgetPublicMediaCache } from "@/lib/media/server";
import { projectMediaTag, purgeCdnTags } from "@/lib/media/cdn";
import { getAdminAccess } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/media/origin";
import { isUuid } from "@/lib/validation/project-draft";

type Params = { params: Promise<{ revisionId: string }> };
const headers = { "Cache-Control": "private, no-store" };
const choices = ["approved", "changes_requested", "rejected"] as const;

export async function POST(request: Request, { params }: Params) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin review is not allowed." }, { status: 403, headers });
  const access = await getAdminAccess();
  if (access.kind === "guest") return Response.json({ error: "Sign in to review submissions." }, { status: 401, headers });
  if (access.kind !== "admin") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
  const { revisionId } = await params;
  if (!isUuid(revisionId)) return Response.json({ error: "Submission was not found." }, { status: 404, headers });
  let input: unknown;
  try { input = await request.json(); } catch { return Response.json({ error: "Enter a valid review decision." }, { status: 400, headers }); }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return Response.json({ error: "Enter a valid review decision." }, { status: 400, headers });
  }
  const body = input as Record<string, unknown>;
  if (!choices.some(choice => choice === body.decision)) {
    return Response.json({ error: "Choose Approve, Request Changes, or Reject." }, { status: 400, headers });
  }
  const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";
  if (feedback.length > 4000 || (body.decision !== "approved" &&
    (feedback.length < 10 || !/[a-z].*[a-z].*[a-z]/i.test(feedback)))) {
    return Response.json({ error: "Give an actionable reason of 10–4000 characters." }, { status: 400, headers });
  }
  const { error } = await access.client.rpc("review_revision", {
    target_revision: revisionId, requested_decision: body.decision,
    review_feedback: feedback || null,
  });
  if (error) {
    if (error.code === "40001" || error.code === "23505") {
      return Response.json({ error: "This submission changed or was already decided. Refresh before reviewing again." }, { status: 409, headers });
    }
    if (error.code === "23514") {
      return Response.json({ error: "Approval is blocked: submission content, category, or attached media is no longer valid." }, { status: 409, headers });
    }
    if (error.code === "22023") return Response.json({ error: "Give an actionable feedback reason." }, { status: 400, headers });
    if (error.code === "42501") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
    if (error.code === "P0002") return Response.json({ error: "Submission was not found." }, { status: 404, headers });
    return Response.json({ error: "Review could not be saved. Check the submission state and retry." }, { status: 500, headers });
  }
  revalidatePath("/admin/reviews");
  revalidatePath(`/admin/reviews/${revisionId}`);
  if (body.decision === "approved") {
    // The replaced revision's media is no longer public: drop it from both caches.
    forgetPublicMediaCache();
    const { data: revision } = await access.client.from("project_revisions")
      .select("project_id").eq("id", revisionId).maybeSingle();
    if (revision?.project_id) await purgeCdnTags([projectMediaTag(revision.project_id)]);
    else console.error("CDN cache purge skipped: approved revision's project was not found", { revisionId });
    revalidatePath("/");
    revalidatePath("/discover");
    revalidatePath("/categories");
    revalidatePath("/categories/[slug]", "page");
    revalidatePath("/projects/[slug]", "page");
  }
  const message = body.decision === "approved" ? "Approved and published. The public archive now shows this revision."
    : body.decision === "changes_requested" ? "Changes requested. The student can read your feedback."
      : "Rejected. The student can read your feedback.";
  return Response.json({ ok: true, message }, { headers });
}
