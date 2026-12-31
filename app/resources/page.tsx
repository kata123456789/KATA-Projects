import type { Metadata } from "next";
import Link from "next/link";
import { ResourceHub, type ResourceCard } from "@/components/resources/ResourceHub";
import { editorialPath, getLatestEditorial } from "@/lib/data/editorial";
import { RESOURCE_TOPICS, resourcePath } from "@/lib/resources/guides";

export const metadata: Metadata = {
  title: "Resource Hub | The Ambition Archive",
  description: "Practical guides for student science projects: choosing a question, designing a fair test, presenting results and publishing your work.",
};

/* Layout follows brilliant.org/resources: a centred title, a search box and a masonry of topic
   cards, each a linked heading over a list of guides. The latest blog posts and opportunities join
   as two more cards when there are any; a failed lookup hides them rather than the page. */
export default async function ResourcesPage() {
  const [posts, opportunities] = await Promise.all([getLatestEditorial("blog_post", 5), getLatestEditorial("opportunity", 5)]);
  const cards: ResourceCard[] = RESOURCE_TOPICS.map(topic => ({
    id: topic.slug,
    title: topic.title,
    href: resourcePath(topic.slug),
    links: topic.guides.map(guide => ({ href: resourcePath(topic.slug, guide.slug), label: guide.title })),
  }));
  if (posts.length > 0) cards.push({ id: "blog", title: "From the Blog", href: "/blog", links: posts.map(post => ({ href: editorialPath(post.kind, post.slug), label: post.title })) });
  if (opportunities.length > 0) cards.push({ id: "opportunities", title: "Competitions & Opportunities", href: "/opportunities", links: opportunities.map(post => ({ href: editorialPath(post.kind, post.slug), label: post.title })) });

  return <div className="resource-page">
    <header className="resource-hero">
      <h1>Resource Hub</h1>
      <p>Practical guides for every stage of a science project, from your first question to publishing your work.</p>
    </header>
    <ResourceHub cards={cards} />
    <p className="resource-help">Still need help? Read the <Link href="/help">Help and FAQ</Link> or <Link href="/contact">contact us</Link>.</p>
  </div>;
}
