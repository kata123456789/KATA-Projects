import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorialListPage } from "@/components/editorial/EditorialListPage";
import { getPublishedEditorial, parseEditorialPage } from "@/lib/data/editorial";

export const metadata: Metadata = {
  title: "Blog | Zim Science Projects Archive",
  description: "Guides on researching, finding project ideas and writing up science projects.",
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const data = await getPublishedEditorial("blog_post", parseEditorialPage((await searchParams).page));
  if (data.outOfRange) notFound();
  return <EditorialListPage basePath="/blog" title="Blog" data={data}
    intro="Guides on researching a question, coming up with project ideas and writing up your work."
    emptyTitle="No posts yet" emptyText="Research guides will appear here once the archive team publishes them." />;
}
