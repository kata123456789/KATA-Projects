import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectPageContent, projectMetadata } from "@/components/projects/ProjectPageContent";

type Props = PageProps<"/projects/[slug]">;

/* The full page: shared links, reloads, and links from anywhere except the Discover and
   category grids, which open the same content in a popup (see their @modal slots). */

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

export default async function ProjectPage({ params }: Props) {
  const content = await ProjectPageContent({ slug: (await params).slug });
  if (!content) notFound();
  return content;
}
