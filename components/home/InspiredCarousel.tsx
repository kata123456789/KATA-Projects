"use client";

import Link from "next/link";
import { ProjectCard } from "@/components/browse/ProjectCard";
import { useSavedProjects } from "@/components/browse/useSavedProjects";
import type { PublicProjectCard } from "@/lib/data/public";
import { Carousel } from "./Carousel";

export function InspiredCarousel({ projects, signedIn, savedIds }: { projects: readonly PublicProjectCard[]; signedIn: boolean; savedIds: string[] }) {
  const saved = useSavedProjects(savedIds);
  return <Carousel label="Recent projects" className="home-inspired" heading={<h2>Get Inspired</h2>} actions={<Link href="/discover" className="home-outline-button">Discover more</Link>}>
    {projects.map((project, index) => <li key={project.id} className="home-inspired-item">
      <ProjectCard project={project} eagerImage={index < 3} save={signedIn ? {
        kind: "student",
        saved: saved.savedIds.has(project.id),
        onToggleSave: (_project, nextSaved) => saved.toggle(project.id, nextSaved),
      } : { kind: "guest" }} />
    </li>)}
  </Carousel>;
}
