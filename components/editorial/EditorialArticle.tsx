import Link from "next/link";
import type { EditorialPost } from "@/lib/data/editorial";
import { deadlineLabel, eventRange, formatTimestamp } from "@/lib/format/editorial-dates";
import { EditorialCover } from "./EditorialCard";
import { RichText } from "./RichText";
import { readingMinutes } from "@/lib/format/read-time";
import { RevealChildren } from "@/components/ui/RevealChildren";

export function EditorialArticle({ post, preview = false }: { post: EditorialPost; preview?: boolean }) {
  const isOpportunity = post.kind === "opportunity";
  const deadline = isOpportunity ? deadlineLabel(post.deadline) : null;
  const dates = isOpportunity ? eventRange(post.eventStartsOn, post.eventEndsOn) : null;
  const published = formatTimestamp(post.publishedAt);
  const backHref = isOpportunity ? "/opportunities" : "/blog";
  return <RevealChildren as="article" className="editorial-article">
    <header className="editorial-article-header">
      {!preview && (isOpportunity
        ? <Link href={backHref} className="editorial-back">All opportunities</Link>
        : <nav className="editorial-breadcrumb" aria-label="Breadcrumb"><ol><li><Link href="/blog">Blog</Link></li><li aria-current="page">{post.title}</li></ol></nav>)}
      <h1>{post.title}</h1>
      <p className="editorial-article-summary">{post.summary}</p>
      {!isOpportunity && <div className="editorial-author">
        <span className="editorial-author-mark" aria-hidden="true">{(post.byline?.trim() || "The Ambition Archive").replace(/^by\s+/i, "").charAt(0).toUpperCase()}</span>
        <div>
          <p className="editorial-author-name">{post.byline?.trim() || "The Ambition Archive"}</p>
          <p className="editorial-author-meta">
            {published && <time dateTime={post.publishedAt ?? undefined}>{published}</time>}
            <span>{readingMinutes(post.body)} min read</span>
          </p>
        </div>
      </div>}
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
    {!isOpportunity && !preview && <aside className="editorial-cta" aria-labelledby="editorial-cta-heading">
      <h2 id="editorial-cta-heading">Put it into practice</h2>
      <p>See how other students wrote up their research, then share your own project when it is ready.</p>
      <div className="editorial-cta-actions">
        <Link href="/discover" className="home-primary-button">Explore student projects</Link>
        <Link href="/blog" className="blog-text-link">More from the blog</Link>
      </div>
    </aside>}
    {isOpportunity && <p className="editorial-disclaimer">Rules, dates and eligibility are set by the organiser. Confirm details on their official page before applying.</p>}
  </RevealChildren>;
}
