"use client";

import Link from "next/link";
import { ProjectCard } from "@/components/browse/ProjectCard";
import { useSavedProjects } from "@/components/browse/useSavedProjects";
import type { PublicProjectCard } from "@/lib/data/public";

export function SimilarProjects({ projects, category, signedIn, savedIds }: {
  projects: readonly PublicProjectCard[];
  category: { slug: string; name: string };
  signedIn: boolean;
  savedIds: string[];
}) {
  const saved = useSavedProjects(savedIds);
  return <aside className="project-similar" aria-labelledby="project-similar-title">
    <h2 id="project-similar-title">Similar projects</h2>
    <ul>
      {projects.map(project => <li key={project.id}>
        <ProjectCard project={project} showCategory save={signedIn ? {
          kind: "student",
          saved: saved.savedIds.has(project.id),
          onToggleSave: (_project, nextSaved) => saved.toggle(project.id, nextSaved),
        } : { kind: "guest" }} />
      </li>)}
    </ul>
    <Link href={`/categories/${encodeURIComponent(category.slug)}`} className="home-outline-button">See more<span className="sr-only"> {category.name} projects</span></Link>
  </aside>;
}

export function SimilarProjectsSkeleton() {
  return <aside className="project-similar" aria-label="Loading similar projects" aria-busy="true">
    <h2>Similar projects</h2>
    <ul aria-hidden="true">
      {[0, 1].map(index => <li key={index} className="project-card"><div className="project-skeleton-cover ui-skeleton" /><div className="project-card-body"><div className="project-skeleton-line ui-skeleton w-4/5" /><div className="project-skeleton-line ui-skeleton w-1/2" /></div></li>)}
    </ul>
  </aside>;
}
