"use client";

import Link from "next/link";
import { useDeferredValue, useId, useState } from "react";

export type ResourceCard = { id: string; title: string; href: string; links: { href: string; label: string }[] };

const normalise = (value: string) => value.toLocaleLowerCase("en").normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** Search box and masonry of topic cards, after brilliant.org/resources. Filtering is client-side over link titles. */
export function ResourceHub({ cards }: { cards: ResourceCard[] }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const statusId = useId();
  const terms = normalise(deferred).split(/\s+/).filter(Boolean);
  const matches = (text: string) => terms.every(term => normalise(text).includes(term));

  const visible = cards.map(card => {
    if (terms.length === 0 || matches(card.title)) return card;
    return { ...card, links: card.links.filter(link => matches(link.label)) };
  }).filter(card => card.links.length > 0);
  const resultCount = visible.reduce((sum, card) => sum + card.links.length, 0);

  return <>
    <div role="search" className="resource-search">
      <label htmlFor={`${statusId}-q`} className="sr-only">Search resources</label>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input id={`${statusId}-q`} type="search" value={query} onChange={event => setQuery(event.target.value)}
        placeholder="Search resources..." autoComplete="off" aria-describedby={statusId} />
    </div>
    <p id={statusId} className="sr-only" role="status">{terms.length > 0 ? `${resultCount} ${resultCount === 1 ? "resource" : "resources"} found` : ""}</p>
    {visible.length === 0
      ? <div className="resource-empty"><h2>No resources match &ldquo;{deferred.trim()}&rdquo;</h2><p>Try a shorter word, or <button type="button" onClick={() => setQuery("")}>clear the search</button>.</p></div>
      : <div className="resource-grid">
        {visible.map(card => <section key={card.id} className="resource-card" aria-labelledby={`${statusId}-${card.id}`}>
          <h2 id={`${statusId}-${card.id}`}><Link href={card.href}>{card.title}</Link></h2>
          <ul>{card.links.map(link => <li key={link.href}><Link href={link.href}>{link.label}</Link></li>)}</ul>
        </section>)}
      </div>}
  </>;
}
