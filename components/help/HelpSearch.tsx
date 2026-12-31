"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useId, useState, type KeyboardEvent } from "react";

export type HelpSearchEntry = { href: string; title: string; category: string; summary: string; text: string };

const normalise = (value: string) => value.toLocaleLowerCase("en").normalize("NFKD").replace(/[̀-ͯ]/g, "");
const MAX_RESULTS = 8;

/** Titles count most, then summaries, then the article body. Every term must appear somewhere. */
function search(entries: HelpSearchEntry[], query: string) {
  const terms = normalise(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return entries.map(entry => {
    const title = normalise(entry.title), summary = normalise(entry.summary), text = normalise(entry.text);
    let score = 0;
    for (const term of terms) {
      if (title.includes(term)) score += 6;
      else if (summary.includes(term)) score += 3;
      else if (text.includes(term) || normalise(entry.category).includes(term)) score += 1;
      else return null;
    }
    return { entry, score };
  }).filter(item => item !== null).sort((a, b) => b.score - a.score).slice(0, MAX_RESULTS).map(item => item.entry);
}

/**
 * The Help Center search, after brilliant.org/help: a rounded search field whose matches open in
 * a list beneath it (an ARIA combobox). Arrow keys move through results and Enter opens one.
 */
export function HelpSearch({ entries }: { entries: HelpSearchEntry[] }) {
  const router = useRouter();
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const deferred = useDeferredValue(query);
  const results = search(entries, deferred);
  const hasQuery = deferred.trim().length > 0;
  const expanded = open && hasQuery;

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActive(index => (index + 1) % results.length);
    } else if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setActive(index => (index <= 0 ? results.length - 1 : index - 1));
    } else if (event.key === "Enter" && expanded) {
      const target = results[active >= 0 ? active : 0];
      if (target) { event.preventDefault(); router.push(target.href); }
    } else if (event.key === "Escape") {
      if (expanded) setOpen(false); else setQuery("");
      setActive(-1);
    }
  }

  return <div className="help-search" role="search">
    <label htmlFor={`${id}-q`} className="sr-only">Search help articles</label>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
    <input id={`${id}-q`} type="search" value={query} placeholder="Search for help..." autoComplete="off" spellCheck={false}
      role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls={`${id}-results`}
      aria-activedescendant={expanded && active >= 0 && results[active] ? `${id}-r${active}` : undefined}
      onChange={event => { setQuery(event.target.value); setOpen(true); setActive(-1); }}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={onKeyDown} />
    <p className="sr-only" role="status">{hasQuery ? `${results.length} ${results.length === 1 ? "article" : "articles"} found` : ""}</p>
    <div id={`${id}-results`} role="listbox" aria-label="Matching help articles" className="help-search-results" hidden={!expanded}>
      {results.length === 0
        ? <p className="help-search-empty">No articles match &ldquo;{deferred.trim()}&rdquo;. Try a shorter word, or <Link href="/contact" onMouseDown={event => event.preventDefault()}>contact us</Link>.</p>
        : results.map((entry, index) => <Link key={entry.href} id={`${id}-r${index}`} href={entry.href} role="option" aria-selected={index === active}
          className="help-search-result" onMouseDown={event => event.preventDefault()} onMouseEnter={() => setActive(index)}>
          <span className="help-search-result-title">{entry.title}</span>
          <span className="help-search-result-meta">{entry.category}</span>
        </Link>)}
    </div>
  </div>;
}
