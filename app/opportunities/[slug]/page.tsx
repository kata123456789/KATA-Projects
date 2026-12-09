import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorialArticle } from "@/components/editorial/EditorialArticle";
import { getPublishedEditorialBySlug } from "@/lib/data/editorial";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPublishedEditorialBySlug("opportunity", (await params).slug).catch(() => null);
  return post ? { title: `${post.title} | Zim Science Projects Archive`, description: post.summary } : { title: "Opportunity not found | Zim Science Projects Archive", robots: { index: false } };
}

export default async function OpportunityPage({ params }: Props) {
  const post = await getPublishedEditorialBySlug("opportunity", (await params).slug);
  if (!post) notFound();
  return <EditorialArticle post={post} />;
}
