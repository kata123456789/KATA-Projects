import Link from "next/link";
import type { EditorialPost } from "@/lib/data/editorial";
import { deadlineLabel, eventRange, formatTimestamp } from "@/lib/format/editorial-dates";
import { EditorialCover } from "./EditorialCard";
import { RichText } from "./RichText";
import { RevealChildren } from "@/components/ui/RevealChildren";

export function EditorialArticle({ post, preview = false }: { post: EditorialPost; preview?: boolean }) {
  const isOpportunity = post.kind === "opportunity";
  const deadline = isOpportunity ? deadlineLabel(post.deadline) : null;
  const dates = isOpportunity ? eventRange(post.eventStartsOn, post.eventEndsOn) : null;
  const published = formatTimestamp(post.publishedAt);
  const backHref = isOpportunity ? "/opportunities" : "/blog";
  return <RevealChildren as="article" className="editorial-article">
    <header className="editorial-article-header">
      {!preview && <Link href={backHref} className="editorial-back">{isOpportunity ? "All opportunities" : "All posts"}</Link>}
      <h1>{post.title}</h1>
      <p className="editorial-article-summary">{post.summary}</p>
      {!isOpportunity && (post.byline || published) && <p className="editorial-article-byline">
        {post.byline && <span>{post.byline}</span>}
        {published && <time dateTime={post.publishedAt ?? undefined}>{published}</time>}
      </p>}
    </header>
    {post.coverUrl && <EditorialCover src={post.coverUrl} alt={post.coverAlt} eager className="editorial-article-cover" />}
    {isOpportunity && (post.organizer || dates || deadline || post.externalUrl) && <section className="editorial-facts" aria-label="Opportunity details">
      <dl>
        {post.organizer && <div><dt>Organiser</dt><dd>{post.organizer}</dd></div>}
        {dates && <div><dt>Event dates</dt><dd>{dates}</dd></div>}
        {deadline && <div><dt>Deadline</dt><dd className={deadline.closed ? "editorial-closed" : undefined}>{deadline.text}</dd></div>}
      </dl>
      {post.externalUrl && <a className="editorial-official-link" href={post.externalUrl} target="_blank" rel="noopener noreferrer nofollow">Visit official page<span className="sr-only"> (opens in a new tab)</span></a>}
    </section>}
    <RichText source={post.body} />
    {isOpportunity && <p className="editorial-disclaimer">Rules, dates and eligibility are set by the organiser. Confirm details on their official page before applying.</p>}
  </RevealChildren>;
}
