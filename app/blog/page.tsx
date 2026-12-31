import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogFeed } from "@/components/blog/BlogFeed";
import { getPublishedEditorial, parseEditorialPage, EDITORIAL_PAGE_SIZE } from "@/lib/data/editorial";

export const metadata: Metadata = {
  title: "Blog | The Ambition Archive",
  description: "Guides on researching, finding project ideas and writing up science projects.",
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = parseEditorialPage((await searchParams).page);
  const data = await getPublishedEditorial("blog_post", page, EDITORIAL_PAGE_SIZE, { withReadingTime: true });
  if (data.outOfRange) notFound();
  return <BlogFeed data={data} />;
}
