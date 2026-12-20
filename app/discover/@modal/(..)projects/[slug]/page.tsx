import type { Metadata } from "next";
import { projectMetadata } from "@/components/projects/ProjectPageContent";
import { ProjectModalPage } from "@/components/projects/ProjectModalPage";

/* /projects/[slug] opened from Discover: the project in a popup over the grid. */
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

export default async function DiscoverProjectModal({ params }: Props) {
  return <ProjectModalPage slug={(await params).slug} />;
}
