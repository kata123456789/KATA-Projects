import Link from "next/link";
import { EditorialCard } from "@/components/editorial/EditorialCard";
import type { EditorialCard as Card } from "@/lib/data/editorial";
import { Carousel } from "./Carousel";

/** Homepage row for opportunities or blog posts. Rendered only when real posts exist. */
export function EditorialRow({ label, title, href, linkLabel, cards, compact = false }: {
  label: string; title: string; href: string; linkLabel: string; cards: Card[]; compact?: boolean;
}) {
  if (!cards.length) return null;
  return <Carousel label={label} className="home-editorial" heading={<h2>{title}</h2>}
    actions={<Link href={href} className="home-dark-button">{linkLabel}</Link>}>
    {cards.map(card => <li key={card.id} className={compact ? "home-editorial-item home-editorial-item-compact" : "home-editorial-item"}>
      <EditorialCard card={card} compact={compact} ruled />
    </li>)}
  </Carousel>;
}
