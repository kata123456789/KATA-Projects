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

export function LegalDocument({ eyebrow, title, lead, summary, sections, related }: {
  eyebrow: string; title: string; lead: ReactNode; summary: ReactNode;
  sections: LegalSection[]; related: { href: string; label: string }[];
}) {
  const ready = legalPagesReady();
  const missing = missingLegalDetails().length;
  return <article className="info-page legal-page">
    <header className="info-intro">
      <p className="info-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="legal-updated">Effective <Fill field="effectiveDate" label="effective date" /></p>
      <p className="info-lead">{lead}</p>
      {!ready && <p className="info-review-notice" role="note"><strong>Draft: not yet in force.</strong> {missing > 0 ? `${missing} highlighted detail${missing === 1 ? "" : "s"} still need${missing === 1 ? "s" : ""} the owner's confirmation, and a` : "A"} qualified lawyer must approve this text before launch.</p>}
    </header>
    <aside className="legal-summary" aria-label="Summary">{summary}</aside>
    <nav className="help-toc" aria-label={`${title} sections`}>
      <ul>{sections.map((section, index) => <li key={section.id}><a href={`#${section.id}`}>{index + 1}. {section.title}</a></li>)}</ul>
    </nav>
    {sections.map((section, index) => <section key={section.id} className="info-section" aria-labelledby={section.id}>
      <h2 id={section.id}>{index + 1}. {section.title}</h2>
      {section.body}
    </section>)}
    <nav className="info-actions" aria-label={`${title} related pages`}>
      {related.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}
    </nav>
  </article>;
}
