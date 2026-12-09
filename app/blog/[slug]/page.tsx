import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorialArticle } from "@/components/editorial/EditorialArticle";
import { getPublishedEditorialBySlug } from "@/lib/data/editorial";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPublishedEditorialBySlug("blog_post", (await params).slug).catch(() => null);
  return post ? { title: `${post.title} | Zim Science Projects Archive`, description: post.summary } : { title: "Post not found | Zim Science Projects Archive", robots: { index: false } };
}

export default async function BlogPostPage({ params }: Props) {
  const post = await getPublishedEditorialBySlug("blog_post", (await params).slug);
  if (!post) notFound();
  return <EditorialArticle post={post} />;
}
