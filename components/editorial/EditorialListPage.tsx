import Link from "next/link";
import type { EditorialCard as Card } from "@/lib/data/editorial";
import { EditorialCard } from "./EditorialCard";
import { RevealChildren } from "@/components/ui/RevealChildren";

type Page = { items: Card[]; page: number; totalPages: number; total: number };

export function EditorialListPage({ basePath, title, intro, emptyTitle, emptyText, data }: {
  basePath: string; title: string; intro: string; emptyTitle: string; emptyText: string; data: Page;
}) {
  const href = (page: number) => page > 1 ? `${basePath}?page=${page}` : basePath;
  return <div className="editorial-list-page">
    <header className="editorial-list-intro">
      <h1>{title}</h1>
      <p>{intro}</p>
    </header>
    <div className="editorial-list-body">
      {data.items.length === 0
        ? <section className="editorial-empty" role="status"><h2>{emptyTitle}</h2><p>{emptyText}</p></section>
        : <RevealChildren as="ul" className="editorial-grid" aria-label={title} stagger>
          {data.items.map((card, index) => <li key={card.id}><EditorialCard card={card} eager={index < 3} /></li>)}
        </RevealChildren>}
      {data.totalPages > 1 && <nav className="editorial-pagination" aria-label={`${title} pages`}>
        {data.page > 1 ? <Link href={href(data.page - 1)}>Previous</Link> : <span />}
        <span>Page {data.page} of {data.totalPages}</span>
        {data.page < data.totalPages ? <Link href={href(data.page + 1)}>Next</Link> : <span />}
      </nav>}
    </div>
  </div>;
}
