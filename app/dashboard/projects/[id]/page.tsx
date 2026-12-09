import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { isUuid } from "@/lib/validation/project-draft";
import { getOwnedProjectStatus } from "@/lib/data/project-status";
import { StartUpdatedRevision } from "@/components/editor/StartUpdatedRevision";

export const metadata: Metadata = { title: "Project Status | Zim Science Projects Archive", robots: { index: false, follow: false } };

const formatDate = (value: string) => new Intl.DateTimeFormat("en-ZW", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Harare",
}).format(new Date(value));

const statusLabels = {
  draft: "Draft", pending_review: "Under Review", changes_requested: "Changes Requested",
  rejected: "Rejected", approved: "Approved",
} as const;

export default async function ProjectStatusPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { id } = await params;
  const path = `/dashboard/projects/${encodeURIComponent(id)}`;
  const viewer = await getCurrentViewer();
  if (!viewer.signedIn) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (!isUuid(id)) notFound();
  const client = await createSupabaseServerClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect(`/login?next=${encodeURIComponent(path)}`);
  const data = await getOwnedProjectStatus(id, user.id);
  if (!data) notFound();
  const { submitted } = await searchParams;
  const latest = data.latest;
  const publicNow = data.publicationState === "published" && data.publishedRevisionNo !== null;
  const canRevise = data.publicationState !== "unpublished"
    && ["approved", "changes_requested", "rejected"].includes(latest.status);
  const feedback = data.review?.feedback?.trim();
  const explanation = data.publicationState === "unpublished"
    ? "This project is no longer visible in the public archive. Contact the archive team about the next step."
    : latest.status === "draft" ? "This version is private. Edit and submit it when ready."
    : latest.status === "pending_review" ? "This submitted version is read only while an administrator reviews it."
    : latest.status === "changes_requested" ? "An administrator has asked for changes. Start a new draft to correct and resubmit it."
    : latest.status === "rejected" ? "This version was not approved. You can create a corrected draft."
    : publicNow ? "This approved version is available in the public archive."
    : "This version was approved, but the project is not currently public.";
  return <div className="editor-start project-status">
    <Link className="editor-back-link" href="/dashboard">← My Projects</Link>
    <span className="editor-private">Private project status</span>
    <h1>{data.title}</h1>
    {submitted === "1" && latest.status === "pending_review" && latest.submittedAt &&
      <div className="project-status-confirmation" role="status"><strong>Submitted for review</strong><p>Your saved revision was received. It is locked and awaiting an administrator decision.</p></div>}
    <div className="project-status-overview">
      <section className="project-status-panel" aria-labelledby="public-status-heading">
        <h2 id="public-status-heading">Public version</h2>
        <p className="project-status-value">{data.publicationState === "unpublished" ? "Unpublished" : publicNow ? "Published" : "Not published"}</p>
        <p>{publicNow ? `Revision ${data.publishedRevisionNo} remains visible in the archive.`
          : data.publicationState === "unpublished" ? "Public access has been removed." : "No version is visible publicly."}</p>
        {publicNow && <Link className="editor-secondary" href={`/projects/${data.slug}`}>View Public Page</Link>}
      </section>
      <section className="project-status-panel" aria-labelledby="revision-status-heading">
        <h2 id="revision-status-heading">Latest version</h2>
        <p className="project-status-value">Revision {latest.revisionNo} · {statusLabels[latest.status]}</p>
        <p>{explanation}</p>
        {latest.submittedAt && <p className="project-status-date">Submitted {formatDate(latest.submittedAt)}</p>}
        {data.review && data.review.revisionNo === latest.revisionNo && <p className="project-status-date">
          {statusLabels[data.review.decision]} {formatDate(data.review.reviewedAt)}</p>}
      </section>
    </div>
    {data.review && <section className="project-status-feedback" aria-labelledby="feedback-heading">
      <h2 id="feedback-heading">Review result for revision {data.review.revisionNo}</h2>
      <p>{statusLabels[data.review.decision]} · {formatDate(data.review.reviewedAt)}</p>
      {feedback && <p className="project-status-feedback-text">{feedback}</p>}
    </section>}
    <section className="project-status-next" aria-labelledby="next-heading">
      <h2 id="next-heading">Next steps</h2>
      <div className="project-status-actions">
        {latest.status === "draft" && data.publicationState !== "unpublished" &&
          <Link className="editor-primary" href={`${path}/edit`}>Continue Editing</Link>}
        <Link className="editor-secondary" href={`${path}/preview`}>
          {latest.status === "draft" ? "Preview Draft" : "View Submitted Version"}</Link>
        {canRevise && <StartUpdatedRevision projectId={id}
          label={latest.status === "approved" ? "Create Updated Version" : "Revise and Resubmit"} />}
      </div>
      {data.publicationState === "unpublished" && <p>Contact the archive team to discuss why this project was unpublished and how to proceed.</p>}
    </section>
  </div>;
}
