import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/editorial/RichText";
import { StillNeedHelp } from "@/components/help/StillNeedHelp";
import { HELP_CATEGORIES, HELP_LAST_UPDATED, findHelpArticle, helpPath, relatedHelpArticles } from "@/lib/help/articles";

type Props = { params: Promise<{ category: string; slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return HELP_CATEGORIES.flatMap(category => category.articles.map(article => ({ category: category.slug, slug: article.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  const found = findHelpArticle(category, slug);
  return found ? { title: `${found.article.title} | Help Center | The Ambition Archive`, description: found.article.summary } : {};
}

const updated = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${HELP_LAST_UPDATED}T00:00:00Z`));

/* After brilliant.org's help articles: breadcrumb, large title, the answer in a narrow reading
   column, a "Last updated" line, then a full-width "also ask" band of related questions. */
export default async function HelpArticlePage({ params }: Props) {
  const { category: categorySlug, slug } = await params;
  const found = findHelpArticle(categorySlug, slug);
  if (!found) notFound();
  const { category, article } = found;
  const related = relatedHelpArticles(category.slug, article.slug);
  return <div className="help-page help-page-article">
    <article className="help-column">
      <nav aria-label="Breadcrumb" className="resource-breadcrumb">
        <ol>
          <li><Link href="/help">Help</Link></li>
          <li><Link href={helpPath(category.slug)}>{category.title}</Link></li>
        </ol>
      </nav>
      <h1 className="help-article-title">{article.title}</h1>
      <p className="help-article-summary">{article.summary}</p>
      <RichText source={article.body} className="resource-body help-article-body" />
      <p className="help-updated">Last updated <time dateTime={HELP_LAST_UPDATED}>{updated}</time></p>
    </article>
    {related.length > 0 && <aside className="help-also" aria-labelledby="help-also-heading">
      <div className="help-column">
        <h2 id="help-also-heading">Students also ask</h2>
        <ul>{related.map(item => <li key={item.article.slug}><Link href={helpPath(item.category.slug, item.article.slug)}>{item.article.title}</Link></li>)}</ul>
      </div>
    </aside>}
    <StillNeedHelp />
  </div>;
}
