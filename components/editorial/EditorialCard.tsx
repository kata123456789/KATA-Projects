import Image from "next/image";
import Link from "next/link";
import type { EditorialCard as Card } from "@/lib/data/editorial";
import { editorialPath } from "@/lib/data/editorial";
import { deadlineLabel, formatTimestamp } from "@/lib/format/editorial-dates";
import { LinkPending } from "@/components/ui/LinkPending";

export function EditorialCover({ src, alt, eager = false, className = "editorial-cover" }: { src: string | null; alt: string; eager?: boolean; className?: string }) {
  if (!src) return <div className={`${className} editorial-cover-empty`} aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 5h17l7 7v31H12z"/><path d="M29 5v8h7M18 22h12M18 28h12M18 34h8"/></svg>
  </div>;
  // Same-origin route; covers are re-encoded and size-limited on upload.
  return <Image src={src} alt={alt} width={1200} height={675} unoptimized className={className} loading={eager ? "eager" : "lazy"} />;
}

/** Homepage variant: cover, then title and details beside a vertical rule, then an outlined call to action. */
function RuledEditorialCard({ card, href, eager, compact, deadline, published }: {
  card: Card; href: string; eager: boolean; compact: boolean;
  deadline: ReturnType<typeof deadlineLabel> | null; published: string | null;
}) {
  const cta = card.kind === "opportunity" ? "View opportunity" : "Read the post";
  return <article className={`editorial-card editorial-card-ruled${compact ? " editorial-card-compact" : ""}`} data-pending-scope>
    <Link href={href} className="editorial-card-link" tabIndex={-1} aria-hidden="true">
      <EditorialCover src={card.coverUrl} alt="" eager={eager} />
    </Link>
    <div className="editorial-card-text">
      <h3><Link href={href} className="editorial-card-title-link">{card.title}<LinkPending /></Link></h3>
      {!compact && <p className="editorial-card-summary">{card.summary}</p>}
      {(deadline || card.organizer || published || card.byline) && <p className="editorial-card-meta">
        {deadline && <span className={deadline.closed ? "editorial-closed" : "editorial-open"}>{deadline.text}</span>}
        {!compact && card.organizer && <span>{card.organizer}</span>}
        {card.byline && <span>{card.byline}</span>}
        {published && <time dateTime={card.publishedAt ?? undefined}>{published}</time>}
      </p>}
    </div>
    <Link href={href} className="home-outline-button editorial-card-cta" tabIndex={-1} aria-hidden="true">{cta}</Link>
  </article>;
}

export function EditorialCard({ card, eager = false, compact = false, ruled = false }: { card: Card; eager?: boolean; compact?: boolean; ruled?: boolean }) {
  const href = editorialPath(card.kind, card.slug);
  const deadline = card.kind === "opportunity" ? deadlineLabel(card.deadline) : null;
  const published = card.kind === "blog_post" ? formatTimestamp(card.publishedAt) : null;
  if (ruled) return <RuledEditorialCard card={card} href={href} eager={eager} compact={compact} deadline={deadline} published={published} />;
  return <article className={`editorial-card${compact ? " editorial-card-compact" : ""}`} data-pending-scope>
    <Link href={href} className="editorial-card-link">
      <EditorialCover src={card.coverUrl} alt={card.coverAlt} eager={eager} />
      <h3>{card.title}</h3>
      <LinkPending />
    </Link>
    {!compact && <p className="editorial-card-summary">{card.summary}</p>}
    {(deadline || card.organizer || published || card.byline) && <p className="editorial-card-meta">
      {deadline && <span className={deadline.closed ? "editorial-closed" : "editorial-open"}>{deadline.text}</span>}
      {!compact && card.organizer && <span>{card.organizer}</span>}
      {card.byline && <span>{card.byline}</span>}
      {published && <time dateTime={card.publishedAt ?? undefined}>{published}</time>}
    </p>}
  </article>;
}
