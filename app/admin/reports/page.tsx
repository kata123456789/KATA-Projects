import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/auth/admin";
import { getAdminReports, parseAdminPage } from "@/lib/data/admin-moderation";
import { ReportDecisionActions } from "@/components/admin/ReportDecisionActions";
import { UnpublishAction } from "@/components/admin/UnpublishAction";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Content Reports | Zim Science Projects Archive", robots: { index: false } };
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ page?: string; status?: string }> };
export default async function ReportsPage({ searchParams }: Props) {
  const access = await getAdminAccess();
  if (access.kind === "guest") redirect("/admin/login?next=/admin/reports");
  if (access.kind !== "admin") notFound();
  const params = await searchParams;
  const data = await getAdminReports(access.client, parseAdminPage(params.page), params.status ?? "open");
  const link = (page: number) => `/admin/reports?status=${data.status}&page=${page}`;
  return <div className="admin-reviews-page">
    <header className="admin-reviews-heading"><div><p className="admin-eyebrow">Archive administration</p><h1>Content reports</h1>
      <p>Review concerns about public projects. Report details are confidential.</p></div>
      <Link className="admin-review-action" href="/admin/projects">Published projects</Link></header>
    <AdminNav current="reports" />
    <nav className="admin-nav admin-status-nav" aria-label="Report status">
      {(["open", "resolved", "dismissed"] as const).map(status => <Link key={status} href={`/admin/reports?status=${status}`} aria-current={data.status === status ? "page" : undefined}>{status[0].toUpperCase() + status.slice(1)}</Link>)}
    </nav>
    <p className="admin-queue-caption">{data.total} {data.status} {data.total === 1 ? "report" : "reports"}</p>
    {data.items.length === 0 ? <div className="admin-queue-empty"><h2>No reports here</h2><p>New reports will appear in the Open tab.</p></div>
      : <ul className="admin-moderation-list">{data.items.map(item => <li key={item.id}>
        <div className="admin-moderation-item-heading"><div><strong>{item.projectTitle}</strong><span className="admin-publication">{item.status}</span></div>
          <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("en-ZW", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Harare" })}</time></div>
        <p><strong>Reason:</strong> {item.reason}</p>
        {item.details && <p className="admin-report-details">{item.details}</p>}
        <div className="admin-moderation-actions">{item.publicHref ? <Link href={item.publicHref}>View public project</Link> : <span>Project is no longer public</span>}
          {item.status === "open" && <ReportDecisionActions id={item.id} />}
          {item.publicHref && <UnpublishAction projectId={item.projectId} title={item.projectTitle} />}</div>
      </li>)}</ul>}
    {data.totalPages > 1 && <nav className="admin-pagination" aria-label="Reports pages"><span>Page {data.page} of {data.totalPages}</span>
      <div>{data.page > 1 && <Link href={link(data.page - 1)}>Previous</Link>} {data.page < data.totalPages && <Link href={link(data.page + 1)}>Next</Link>}</div></nav>}
  </div>;
}
