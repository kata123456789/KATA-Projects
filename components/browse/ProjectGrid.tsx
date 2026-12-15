import type { CSSProperties } from "react";
import type { PublicProjectCard as Project } from "@/lib/data/public";
import { ProjectCard, type CardSave } from "./ProjectCard";
import { RevealChildren } from "@/components/ui/RevealChildren";

export interface ProjectGridProps {
  projects: readonly Project[];
  saveFor: (project: Project) => CardSave;
  loading?: boolean;
  loadingCount?: number;
  label?: string;
  showCategory?: boolean;
}

export function ProjectGrid({ projects, saveFor, loading = false, loadingCount = 8, label = "Projects", showCategory = false }: ProjectGridProps) {
  if (loading) return <div className="project-grid" role="status" aria-label="Loading projects" aria-live="polite" aria-busy="true">
    {Array.from({ length: loadingCount }, (_, index) => <div key={index} className="project-card" aria-hidden="true"><div className="project-skeleton-cover ui-skeleton"/><div className="project-card-body"><div className="project-skeleton-line ui-skeleton w-4/5"/><div className="project-skeleton-line ui-skeleton w-1/3"/><div className="project-skeleton-line ui-skeleton w-1/2"/></div></div>)}
  </div>;
  return <RevealChildren className="project-grid" role="list" aria-label={label} stagger>
    {projects.map((project, index) => <div role="listitem" key={project.id} className="project-grid-item" style={{ "--stagger": index % 12 } as CSSProperties}><ProjectCard project={project} save={saveFor(project)} eagerImage={index < 4} showCategory={showCategory} /></div>)}
  </RevealChildren>;
}
