import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/editorial/RichText";
import { RESOURCE_TOPICS, findResourceGuide, resourcePath } from "@/lib/resources/guides";

type Props = { params: Promise<{ topic: string; slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return RESOURCE_TOPICS.flatMap(topic => topic.guides.map(guide => ({ topic: topic.slug, slug: guide.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic, slug } = await params;
  const found = findResourceGuide(topic, slug);
  return found ? { title: `${found.guide.title} | The Ambition Archive`, description: found.guide.summary } : {};
}

/* Article layout follows brilliant.org's resource pages: breadcrumb, large title, an answer-first
   opening paragraph, then sections in a narrow reading column, closing with related guides. */
export default async function ResourceGuidePage({ params }: Props) {
  const { topic: topicSlug, slug } = await params;
  const found = findResourceGuide(topicSlug, slug);
  if (!found) notFound();
  const { topic, guide } = found;
  const related = topic.guides.filter(item => item.slug !== guide.slug);
  return <div className="resource-page">
    <article className="resource-article">
      <nav aria-label="Breadcrumb" className="resource-breadcrumb">
        <ol>
          <li><Link href="/resources">Resource Hub</Link></li>
          <li><Link href={resourcePath(topic.slug)}>{topic.title}</Link></li>
        </ol>
      </nav>
      <h1>{guide.title}</h1>
      <RichText source={guide.body} className="resource-body" />
      {related.length > 0 && <aside className="resource-related" aria-labelledby="resource-related-heading">
        <h2 id="resource-related-heading">More in {topic.title}</h2>
        <ul>{related.map(item => <li key={item.slug}><Link href={resourcePath(topic.slug, item.slug)}>{item.title}</Link></li>)}</ul>
      </aside>}
      <p className="resource-help">Still need help? Read the <Link href="/help">Help and FAQ</Link> or <Link href="/contact">contact us</Link>.</p>
    </article>
  </div>;
}
