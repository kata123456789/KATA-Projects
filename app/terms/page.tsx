import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms draft | Zim Science Projects Archive",
  description: "Review-required draft terms for browsing and submitting science projects. Owner and legal review is required before public launch.",
  robots: { index: false, follow: false },
};

export default function TermsPage() {
  return <article className="info-page">
    <header className="info-intro">
      <p className="info-eyebrow">Policy draft</p>
      <h1>Terms</h1>
      <p className="info-lead">These notes explain the intended archive use and review process. They are not final terms of service.</p>
      <p className="info-review-notice"><strong>Owner and legal review required before public launch.</strong> The operator identity, contact route, project licence and reuse permissions, removal/dispute process, and applicable legal terms still need decisions.</p>
    </header>
    <section className="info-section" aria-labelledby="terms-use">
      <h2 id="terms-use">Using the archive</h2>
      <p>Visitors can browse projects that have been approved and are currently published. Students can save projects and prepare their own drafts. Public project content is shared for reading and learning; these draft notes do not grant a licence to republish or reuse another contributor&apos;s work.</p>
    </section>
    <section className="info-section" aria-labelledby="terms-submissions">
      <h2 id="terms-submissions">Submitting work</h2>
      <p>Submit work you created or have permission to share. Credit collaborators and sources, describe results honestly, and follow the <Link href="/guidelines">submission guidelines</Link>. Do not upload material that exposes personal information about you or others in public images or PDFs.</p>
    </section>
    <section className="info-section" aria-labelledby="terms-review">
      <h2 id="terms-review">Review and changes</h2>
      <p>An administrator reviews a submitted version before publication and may return, reject or approve it. Approval does not guarantee permanent display: a published project may later be unpublished after a report or review. A newer submitted version does not replace the public version until it is approved.</p>
    </section>
    <section className="info-section" aria-labelledby="terms-unresolved">
      <h2 id="terms-unresolved">Terms still to be settled</h2>
      <p>Before launch, the owner and legal reviewer must define the rights a contributor grants the archive to display their work, any permitted reuse by visitors, and a process for copyright, privacy and removal requests. No governing-law or dispute-resolution term is stated here until reviewed.</p>
    </section>
    <nav className="info-actions" aria-label="Terms related pages"><Link href="/privacy">Read privacy draft</Link><Link href="/discover">Explore projects</Link></nav>
  </article>;
}
