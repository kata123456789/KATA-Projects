import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndex } from "@/components/editorial/BlogIndex";
import { getPublishedEditorial, parseEditorialPage } from "@/lib/data/editorial";

export const metadata: Metadata = {
  title: "Blog | The Ambition Archive",
  description: "Guides on researching, finding project ideas and writing up science projects.",
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const data = await getPublishedEditorial("blog_post", parseEditorialPage((await searchParams).page));
  if (data.outOfRange) notFound();
  return <BlogIndex data={data} />;
}
