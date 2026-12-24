import Link from "next/link";
import type { EditorialCard as Card } from "@/lib/data/editorial";
import { editorialPath } from "@/lib/data/editorial";
import { formatTimestamp } from "@/lib/format/editorial-dates";
import { LinkPending } from "@/components/ui/LinkPending";
import { RevealChildren } from "@/components/ui/RevealChildren";
import { EditorialCard, EditorialCover } from "./EditorialCard";

type Page = { items: Card[]; page: number; totalPages: number; total: number };

/** How many posts sit in the "Latest posts" list beside the lead post on page one. */
const LATEST_COUNT = 4;

function PostDate({ card }: { card: Card }) {
  const published = formatTimestamp(card.publishedAt);
  return published ? <time dateTime={card.publishedAt ?? undefined}>{published}</time> : null;
}

function LeadPost({ card }: { card: Card }) {
  const href = editorialPath(card.kind, card.slug);
  return <article className="blog-lead" data-pending-scope>
    <Link href={href} className="blog-lead-cover editorial-card-link" tabIndex={-1} aria-hidden="true">
      <EditorialCover src={card.coverUrl} alt="" eager />
    </Link>
    <h2><Link href={href}>{card.title}<LinkPending /></Link></h2>
    <p className="blog-lead-summary">{card.summary}</p>
    <p className="blog-post-meta">
      {card.byline && <span className="blog-post-byline">{card.byline}</span>}
      <PostDate card={card} />
    </p>
  </article>;
}

function LatestItem({ card }: { card: Card }) {
  const href = editorialPath(card.kind, card.slug);
  return <li className="blog-latest-item" data-pending-scope>
    <div className="blog-latest-text">
      <h3><Link href={href}>{card.title}<LinkPending /></Link></h3>
      <p className="blog-post-meta">
        {card.byline && <span className="blog-post-byline">{card.byline}</span>}
        <PostDate card={card} />
      </p>
    </div>
    <Link href={href} className="blog-latest-thumb editorial-card-link" tabIndex={-1} aria-hidden="true">
      <EditorialCover src={card.coverUrl} alt="" />
    </Link>
  </li>;
}

/** Blog index: page one leads with the newest post beside a short "Latest posts" list, then a grid of the rest. */
export function BlogIndex({ data }: { data: Page }) {
  const href = (page: number) => page > 1 ? `/blog?page=${page}` : "/blog";
  const first = data.page === 1;
  const lead = first ? data.items[0] : undefined;
  const latest = first ? data.items.slice(1, 1 + LATEST_COUNT) : [];
  const rest = first ? data.items.slice(1 + LATEST_COUNT) : data.items;

  return <div className="blog-index">
    <header className="blog-hero">
      <h1>The Ambition Archive blog</h1>
      <p>Guides on researching a question, coming up with project ideas and writing up your work.</p>
      <div className="blog-hero-actions">
        <Link href="/discover" className="home-primary-button">Explore student projects</Link>
        <Link href="/guidelines" className="blog-text-link">Read the publishing guidelines</Link>
      </div>
    </header>

    {data.items.length === 0
      ? <section className="editorial-empty" role="status"><h2>No posts yet</h2><p>Research guides will appear here once the archive team publishes them.</p></section>
      : <>
        {lead && <section className={latest.length ? "blog-top" : "blog-top blog-top-single"} aria-label="Newest posts">
          <LeadPost card={lead} />
          {latest.length > 0 && <div className="blog-latest">
            <h2 className="blog-latest-heading">Latest posts</h2>
            <ul>{latest.map(card => <LatestItem key={card.id} card={card} />)}</ul>
          </div>}
        </section>}

        {rest.length > 0 && <section className="blog-more" aria-labelledby="blog-more-heading">
          <h2 id="blog-more-heading" className="blog-section-heading">{first ? "More posts" : `Posts, page ${data.page}`}</h2>
          <RevealChildren as="ul" className="blog-grid" aria-labelledby="blog-more-heading" stagger>
            {rest.map((card, index) => <li key={card.id}><EditorialCard card={card} eager={!first && index < 3} /></li>)}
          </RevealChildren>
        </section>}
      </>}

    {data.totalPages > 1 && <nav className="editorial-pagination blog-pagination" aria-label="Blog pages">
      {data.page > 1 ? <Link href={href(data.page - 1)}>Previous</Link> : <span />}
      <span>Page {data.page} of {data.totalPages}</span>
      {data.page < data.totalPages ? <Link href={href(data.page + 1)}>Next</Link> : <span />}
    </nav>}
  </div>;
}
