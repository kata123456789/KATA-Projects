import Link from "next/link";
import type { EditorialCard } from "@/lib/data/editorial";
import { editorialPath } from "@/lib/data/editorial";
import { formatTimestamp } from "@/lib/format/editorial-dates";
import { EditorialCover } from "@/components/editorial/EditorialCard";
import { LinkPending } from "@/components/ui/LinkPending";
import { RevealChildren } from "@/components/ui/RevealChildren";

type Page = { items: EditorialCard[]; page: number; totalPages: number };

/** One feed card: cover, title, then date · reading time, after blog.brilliant.org. */
export function BlogCard({ card, eager = false }: { card: EditorialCard; eager?: boolean }) {
  const published = formatTimestamp(card.publishedAt);
  return <article className="blog-card" data-pending-scope>
    <Link href={editorialPath(card.kind, card.slug)} className="blog-card-link">
      <EditorialCover src={card.coverUrl} alt={card.coverAlt} eager={eager} className="blog-card-cover" />
      <h2>{card.title}</h2>
      <LinkPending />
    </Link>
    {(published || card.readingMinutes) && <p className="blog-card-meta">
      {published && <time dateTime={card.publishedAt ?? undefined}>{published}</time>}
      {published && card.readingMinutes && <span aria-hidden="true">·</span>}
      {card.readingMinutes && <span>{card.readingMinutes} min read</span>}
    </p>}
  </article>;
}

export function BlogFeed({ data }: { data: Page }) {
  const href = (page: number) => page > 1 ? `/blog?page=${page}` : "/blog";
  return <div className="blog-feed-page">
    <h1 className="blog-feed-title">Guides for researching and writing up science projects</h1>
    {data.items.length === 0
      ? <section className="blog-empty" role="status"><h2>No posts yet</h2><p>Research guides will appear here once the archive team publishes them.</p></section>
      : <RevealChildren as="ul" className="blog-feed" aria-label="Blog posts" stagger>
        {data.items.map((card, index) => <li key={card.id}><BlogCard card={card} eager={index < 3} /></li>)}
      </RevealChildren>}
    {data.totalPages > 1 && <nav className="blog-pagination" aria-label="Blog pages">
      {data.page > 1 ? <Link href={href(data.page - 1)}>Newer posts</Link> : <span />}
      <span>Page {data.page} of {data.totalPages}</span>
      {data.page < data.totalPages ? <Link href={href(data.page + 1)}>Older posts</Link> : <span />}
    </nav>}
  </div>;
}
