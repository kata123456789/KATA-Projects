import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/auth/admin";
import { getAdminReviewDetail } from "@/lib/data/admin-review-detail";
import { ProjectDetail } from "@/components/projects/ProjectDetail";
import { ReviewDecisionPanel } from "@/components/admin/ReviewDecisionPanel";

export const metadata: Metadata = { title: "Review Submission | Zim Science Projects Archive", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function dateLabel(value: string | null) {
  if (!value) return "Unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-ZW", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    timeZone: "Africa/Harare", timeZoneName: "short",
  }).format(date);
}

export default async function ReviewDetailPage({ params }: { params: Promise<{ revisionId: string }> }) {
  const { revisionId } = await params;
  const access = await getAdminAccess();
  if (access.kind === "guest") redirect(`/admin/login?next=${encodeURIComponent(`/admin/reviews/${revisionId}`)}`);
  if (access.kind !== "admin") notFound();
  const data = await getAdminReviewDetail(access.client, revisionId);
  if (!data) notFound();
  return <div className="admin-review-detail">
    <div className="admin-review-detail-top">
      <Link href="/admin/reviews" prefetch={false}>← Review queue</Link>
      <span>Private submitted snapshot · Revision {data.revisionNo}</span>
    </div>
    <div className="admin-review-context">
      <div><strong>{data.status === "pending_review" ? "Awaiting review" : "Decision recorded"}</strong>
        <p>Submitted <time dateTime={data.submittedAt ?? undefined}>{dateLabel(data.submittedAt)}</time>. This is the exact read-only revision sent for review.</p></div>
      <p>{data.publishedRevisionId && data.publishedRevisionId !== data.revisionId
        ? "An earlier approved version remains the public version until this update is approved."
        : data.publishedRevisionId === data.revisionId && data.publicationState === "published"
          ? "This revision is the current public version." : "This revision is not currently public."}</p>
    </div>
    <ProjectDetail project={data.project} privatePreview />
    <div className="admin-review-footer">
      <section className="admin-review-attachments" aria-labelledby="review-files-title">
        <h2 id="review-files-title">Submitted attachments</h2>
        {data.attachments.length === 0 ? <p>No files were attached.</p> : <ul>{data.attachments.map(file => <li key={file.id}>
          <div><strong>{file.name}</strong><span>{file.type === "report_pdf" ? "PDF report" : "Image"} · {file.status}</span></div>
          {file.url ? <a href={file.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${file.name} in a new tab`}>Open file</a> : <span>Access unavailable</span>}
        </li>)}</ul>}
      </section>
      <ReviewDecisionPanel revisionId={data.revisionId} pending={data.status === "pending_review"} previous={data.review} />
    </div>
  </div>;
}
