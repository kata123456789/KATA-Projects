import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RESOURCE_TOPICS, findResourceTopic, resourcePath } from "@/lib/resources/guides";

type Props = { params: Promise<{ topic: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return RESOURCE_TOPICS.map(topic => ({ topic: topic.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = findResourceTopic((await params).topic);
  return topic ? { title: `${topic.title} | Resource Hub | The Ambition Archive`, description: topic.summary } : {};
}

export default async function ResourceTopicPage({ params }: Props) {
  const topic = findResourceTopic((await params).topic);
  if (!topic) notFound();
  return <div className="resource-page">
    <article className="resource-article">
      <nav aria-label="Breadcrumb" className="resource-breadcrumb">
        <ol><li><Link href="/resources">Resource Hub</Link></li></ol>
      </nav>
      <h1>{topic.title}</h1>
      <p className="resource-lead">{topic.summary}</p>
      <ul className="resource-topic-list">
        {topic.guides.map(guide => <li key={guide.slug}>
          <Link href={resourcePath(topic.slug, guide.slug)}>
            <h2>{guide.title}</h2>
            <p>{guide.summary}</p>
          </Link>
        </li>)}
      </ul>
    </article>
  </div>;
}
