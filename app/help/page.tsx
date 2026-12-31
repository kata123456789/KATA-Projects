import type { Metadata } from "next";
import Link from "next/link";
import { HelpSearch, type HelpSearchEntry } from "@/components/help/HelpSearch";
import { StillNeedHelp } from "@/components/help/StillNeedHelp";
import { HELP_CATEGORIES, helpPath } from "@/lib/help/articles";

export const metadata: Metadata = {
  title: "Help Center | The Ambition Archive",
  description: "Answers about publishing a student science project, the review process, images and PDF reports, saved projects, your account and privacy.",
};

/** Plain text for search: Markdown links keep their words, emphasis and heading marks go. */
const plain = (markdown: string) => markdown.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*#>]/g, " ").replace(/\s+/g, " ");

/* Layout follows brilliant.org/help: a centred title over a rounded search box, then a masonry of
   category cards, each a linked heading over its articles; a Resource Hub band and a contact line close it. */
export default function HelpPage() {
  const entries: HelpSearchEntry[] = HELP_CATEGORIES.flatMap(category => category.articles.map(article => ({
    href: helpPath(category.slug, article.slug), title: article.title, category: category.title, summary: article.summary, text: plain(article.body),
  })));
  return <div className="help-page">
    <header className="help-hero">
      <h1>Help Center</h1>
      <HelpSearch entries={entries} />
    </header>
    <div className="help-grid">
      {HELP_CATEGORIES.map(category => <section key={category.slug} className="help-card" aria-labelledby={`help-${category.slug}`}>
        <h2 id={`help-${category.slug}`}><Link href={helpPath(category.slug)}>{category.title}</Link></h2>
        <ul>{category.articles.map(article => <li key={article.slug}><Link href={helpPath(category.slug, article.slug)}>{article.title}</Link></li>)}</ul>
      </section>)}
    </div>
    <section className="help-band" aria-labelledby="help-resources">
      <h2 id="help-resources">Resource Hub</h2>
      <p>Choosing a research question, designing a fair test or writing up your results? Practical guides for every stage of a science project are in our Resource Hub.</p>
      <Link href="/resources" className="help-band-button">Resource Hub</Link>
    </section>
    <StillNeedHelp />
  </div>;
}
