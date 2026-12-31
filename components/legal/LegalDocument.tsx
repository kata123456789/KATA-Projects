import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL_DETAILS, legalPagesReady, missingLegalDetails, type LegalDetailKey } from "@/lib/legal";

/** One owner-supplied fact, or a highlighted blank naming what is missing. */
export function Fill({ field, label }: { field: LegalDetailKey; label: string }) {
  const value = LEGAL_DETAILS[field];
  return value ? <>{value}</> : <mark className="legal-blank">[{label}]</mark>;
}

/** The operator's privacy inbox if set, otherwise just the contact form. */
export function ContactRoute({ topic = "privacy" }: { topic?: "privacy" | "general" }) {
  return <>the <Link href={`/contact?topic=${topic}`}>Contact us</Link> form (choose &ldquo;{topic === "privacy" ? "Privacy or data request" : "General question"}&rdquo;) or email <Fill field="contactEmail" label="contact email address" /></>;
}

export type LegalSection = { id: string; title: string; body: ReactNode };

/**
 * A policy page after brilliant.org/privacy and /terms-of-use: a plain document column with a
 * bold effective date, and either an uppercase link to the snapshot at the end (Privacy) or a
 * "Jump to..." list of sections beside the column that includes it (Terms).
 */
export function LegalDocument({ title, lead, snapshot, sections, jumpTo = false, variant }: {
  title: string; lead: ReactNode; snapshot: { id: string; title: string; body: ReactNode };
  sections: LegalSection[]; jumpTo?: boolean; variant: "privacy" | "terms";
}) {
  const ready = legalPagesReady();
  const missing = missingLegalDetails().length;
  return <div className={`legal-doc legal-doc-${variant}${jumpTo ? " legal-doc-with-jump" : ""}`}>
    <article className="legal-main">
      <h1>{title}</h1>
      <p className="legal-effective"><strong>Effective as of: <Fill field="effectiveDate" label="effective date" /></strong></p>
      {!ready && <p className="legal-draft-notice" role="note"><strong>Draft: not yet in force.</strong> {missing > 0 ? `${missing} highlighted detail${missing === 1 ? "" : "s"} still need${missing === 1 ? "s" : ""} the owner's confirmation, and a` : "A"} qualified lawyer must approve this text before launch.</p>}
      {!jumpTo && <p><a href={`#${snapshot.id}`} className="legal-snapshot-link">{snapshot.title}</a></p>}
      {lead}
      {sections.map(section => <section key={section.id} className="legal-section" aria-labelledby={section.id}>
        <h2 id={section.id}>{section.title}</h2>
        {section.body}
      </section>)}
      <section className="legal-section legal-snapshot" aria-labelledby={snapshot.id}>
        <h2 id={snapshot.id}>{snapshot.title}</h2>
        {snapshot.body}
      </section>
    </article>
    {jumpTo && <nav className="legal-jump" aria-label={`${title} sections`}>
      <h2>Jump to...</h2>
      <ul>
        {sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}
        <li><a href={`#${snapshot.id}`}>{snapshot.title}</a></li>
      </ul>
    </nav>}
  </div>;
}

/** A scrollable table for snapshot summaries; the wrapper keeps wide tables usable on phones. */
export function LegalTable({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return <div className="legal-table-wrap" role="region" aria-label={caption} tabIndex={0}>
    <table className="legal-table">
      <caption className="sr-only">{caption}</caption>
      <thead><tr>{head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, i) => i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}
