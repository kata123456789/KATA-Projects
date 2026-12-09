import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About | Zim Science Projects Archive",
  description: "A Zimbabwe-first archive for discovering student science fair projects and preserving student research.",
};

export default function AboutPage() {
  return <article className="info-page">
    <header className="info-intro">
      <p className="info-eyebrow">The archive</p>
      <h1>About Zim Science Projects Archive</h1>
      <p className="info-lead">A place for students to discover past science fair projects from Zimbabwe and preserve their own work for others to learn from.</p>
    </header>
    <section className="info-section" aria-labelledby="about-purpose">
      <h2 id="about-purpose">Why it exists</h2>
      <p>A finished project can keep teaching long after a fair ends. The archive brings project questions, methods, results and conclusions together so students can explore ideas, see how research was carried out and build on what they learn.</p>
    </section>
    <section className="info-section" aria-labelledby="about-workflow">
      <h2 id="about-workflow">How it works</h2>
      <p>Students can write and save their projects as drafts, then submit a complete version for administrator review. Only an approved, currently published version appears in the public archive. A published version stays available while a later update is reviewed, unless it is unpublished.</p>
      <p>Browse by subject or search the archive, then read the research behind each published project. If you want to preserve your own work, read the submission guidelines before you begin.</p>
    </section>
    <nav className="info-actions" aria-label="About next steps">
      <Link href="/discover">Explore projects</Link>
      <Link href="/guidelines">Submission guidelines</Link>
    </nav>
  </article>;
}
