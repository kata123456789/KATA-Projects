import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/auth/admin";
import { parseAdminPage } from "@/lib/data/admin-moderation";
import { getAdminMessages, parseMessageStatus } from "@/lib/data/admin-messages";
import { MessageActions } from "@/components/admin/MessageActions";
import { CONTACT_TOPIC_LABELS } from "@/lib/validation/contact";

export const metadata: Metadata = { title: "Messages | The Ambition Archive", robots: { index: false } };
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ page?: string; status?: string }> };

const intro = "Messages sent from the Contact us page. They contain personal details: reply from your own email and keep them confidential.";
const formatDate = (value: string) => new Date(value).toLocaleString("en-ZW", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Harare" });

export default async function MessagesPage({ searchParams }: Props) {
  const access = await getAdminAccess();
  if (access.kind === "guest") redirect("/admin/login?next=/admin/messages");
  if (access.kind !== "admin") notFound();
  const params = await searchParams;
  const data = await getAdminMessages(access.client, parseAdminPage(params.page), parseMessageStatus(params.status));
  const link = (page: number) => `/admin/messages?status=${data.status}&page=${page}`;
  return <div className="admin-reviews-page">
    <header className="admin-reviews-heading"><div><p className="admin-eyebrow">Archive administration</p><h1>Messages</h1><p>{intro}</p></div></header>
    <nav className="admin-nav admin-status-nav" aria-label="Message status">
      {(["open", "handled"] as const).map(status => <Link key={status} href={`/admin/messages?status=${status}`} aria-current={data.status === status ? "page" : undefined}>{status === "open" ? "Open" : "Handled"}</Link>)}
    </nav>
    <p className="admin-queue-caption">{data.total} {data.status} {data.total === 1 ? "message" : "messages"}{data.status === "open" && data.total > 0 ? ", oldest first" : ""}</p>
    {data.items.length === 0 ? <div className="admin-queue-empty"><h2>No messages here</h2><p>{data.status === "open" ? "New messages from the Contact us page will appear here." : "Messages you mark as handled will appear here."}</p></div>
      : <ul className="admin-moderation-list">{data.items.map(item => <li key={item.id}>
        <div className="admin-moderation-item-heading"><div><strong>{item.name}</strong><span className="admin-message-topic" data-topic={item.topic}>{CONTACT_TOPIC_LABELS[item.topic]}</span></div>
          <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time></div>
        <div className="admin-message-meta"><a href={`mailto:${encodeURIComponent(item.email).replace(/%40/g, "@")}?subject=${encodeURIComponent("Re: your message to The Ambition Archive")}`}>{item.email}</a>
          {item.handledAt && <span>Handled {formatDate(item.handledAt)}</span>}</div>
        <p className="admin-report-details">{item.message}</p>
        <div className="admin-moderation-actions"><MessageActions id={item.id} status={item.status} sender={item.name} /></div>
      </li>)}</ul>}
    {data.totalPages > 1 && <nav className="admin-pagination" aria-label="Message pages"><span>Page {data.page} of {data.totalPages}</span>
      <div>{data.page > 1 && <Link href={link(data.page - 1)}>Previous</Link>} {data.page < data.totalPages && <Link href={link(data.page + 1)}>Next</Link>}</div></nav>}
  </div>;
}
