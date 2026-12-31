import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StillNeedHelp } from "@/components/help/StillNeedHelp";
import { HELP_CATEGORIES, findHelpCategory, helpPath } from "@/lib/help/articles";

type Props = { params: Promise<{ category: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return HELP_CATEGORIES.map(category => ({ category: category.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = findHelpCategory((await params).category);
  return category ? { title: `${category.title} | Help Center | The Ambition Archive`, description: `Help articles about ${category.title.toLowerCase()} on The Ambition Archive.` } : {};
}

/* After brilliant.org/help/<category>: breadcrumb, title, a rule, then one card per article with its answer-first summary. */
export default async function HelpCategoryPage({ params }: Props) {
  const category = findHelpCategory((await params).category);
  if (!category) notFound();
  return <div className="help-page">
    <div className="help-column">
      <nav aria-label="Breadcrumb" className="resource-breadcrumb">
        <ol><li><Link href="/help">Help</Link></li></ol>
      </nav>
      <h1 className="help-category-title">{category.title}</h1>
      <ul className="help-article-list">
        {category.articles.map(article => <li key={article.slug}>
          <Link href={helpPath(category.slug, article.slug)}>
            <h2>{article.title}</h2>
            <p>{article.summary}</p>
          </Link>
        </li>)}
      </ul>
    </div>
    <StillNeedHelp />
  </div>;
}
