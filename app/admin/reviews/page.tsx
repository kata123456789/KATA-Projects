import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { notFound, redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/auth/admin";
import { getReviewQueue, parseReviewPage } from "@/lib/data/admin-reviews";
import { ReviewQueueRefresh } from "@/components/admin/ReviewQueueRefresh";

export const metadata: Metadata = { title: "Project Reviews | Zim Science Projects Archive", robots: { index: false } };
export const dynamic = "force-dynamic";

function dateLabel(value: string) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Time unavailable";
  return new Intl.DateTimeFormat("en-ZW", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    timeZone: "Africa/Harare", timeZoneName: "short",
  }).format(date);
}

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const access = await getAdminAccess();
  if (access.kind === "guest") redirect("/admin/login?next=/admin/reviews");
  if (access.kind === "forbidden") notFound();

  const { page: rawPage } = await searchParams;
  const queue = await getReviewQueue(access.client, parseReviewPage(rawPage));
  return <div className="admin-reviews-page">
    <header className="admin-reviews-heading">
      <div><p className="admin-eyebrow">Archive administration</p><h1>Project Reviews</h1>
        <p>Review student submissions in the order they were received.</p></div>
      <ReviewQueueRefresh />
    </header>
    <AdminNav current="reviews" />
    <section className="admin-queue-summary" aria-label="Review queue summary">
      <span>Pending review</span><strong>{queue.total}</strong>
    </section>
    {queue.items.length === 0 ? <section className="admin-queue-empty" role="status">
      <h2>No submissions waiting</h2><p>New submissions will appear here after students send them for review.</p>
    </section> : <section aria-label="Pending submissions">
      <p className="admin-queue-caption">Oldest submissions first · Page {queue.page} of {queue.totalPages}</p>
      <div className="admin-table-wrap"><table className="admin-review-table">
        <thead><tr><th scope="col">Project</th><th scope="col">Category</th><th scope="col">Student</th>
          <th scope="col">Submitted</th><th scope="col">Publication</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
        <tbody>{queue.items.map(item => <tr key={item.id}>
          <th scope="row">{item.title}</th><td>{item.category}</td><td>{item.student}</td>
          <td><time dateTime={item.submittedAt}>{dateLabel(item.submittedAt)}</time></td>
          <td><span className="admin-publication">{item.publication}</span></td>
          <td><Link className="admin-review-action" href={`/admin/reviews/${item.id}`} prefetch={false} aria-label={`Review ${item.title}`}>Review</Link></td>
        </tr>)}</tbody>
      </table></div>
      <ul className="admin-review-cards">{queue.items.map(item => <li key={item.id}>
        <div className="admin-review-card-top"><h2>{item.title}</h2><span className="admin-publication">{item.publication}</span></div>
        <dl><div><dt>Category</dt><dd>{item.category}</dd></div><div><dt>Student</dt><dd>{item.student}</dd></div>
          <div><dt>Submitted</dt><dd><time dateTime={item.submittedAt}>{dateLabel(item.submittedAt)}</time></dd></div></dl>
        <Link className="admin-review-action" href={`/admin/reviews/${item.id}`} prefetch={false} aria-label={`Review ${item.title}`}>Review</Link>
      </li>)}</ul>
    </section>}
    {queue.totalPages > 1 && <nav className="admin-pagination" aria-label="Review queue pages">
      {queue.page > 1 ? <Link href={`/admin/reviews?page=${queue.page - 1}`} prefetch={false}>Previous</Link> : <span />}
      <span>Page {queue.page} of {queue.totalPages}</span>
      {queue.page < queue.totalPages ? <Link href={`/admin/reviews?page=${queue.page + 1}`} prefetch={false}>Next</Link> : <span />}
    </nav>}
  </div>;
}
