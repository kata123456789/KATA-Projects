import type { Metadata } from "next";
import { projectMetadata } from "@/components/projects/ProjectPageContent";
import { ProjectModalPage } from "@/components/projects/ProjectModalPage";

/* /projects/[slug] opened from a category grid: the project in a popup over the grid.
   The category route already uses `slug`, so the project parameter is named `project`. */
type Props = { params: Promise<{ slug: string; project: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).project);
}

export default async function CategoryProjectModal({ params }: Props) {
  return <ProjectModalPage slug={(await params).project} />;
}
