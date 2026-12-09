"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProjectGrid } from "./ProjectGrid";
import { useSavedProjects } from "./useSavedProjects";
import type { SavedProjectPage } from "@/lib/data/saved";
import { ArchiveEmptyVisual } from "@/components/ui/ArchiveEmptyVisual";

export function SavedProjects({ projects }: { projects: SavedProjectPage }) {
  const router = useRouter();
  const saved = useSavedProjects(projects.items.map(item => item.id));
  const visible = projects.items.filter(item => saved.savedIds.has(item.id));

  return <div className="saved-page">
    <header className="saved-page-intro">
      <h1>Saved Projects</h1>
      <p>Return to the published projects you’ve saved.</p>
    </header>
    <nav className="dashboard-section-tabs" aria-label="Student projects">
      <Link href="/dashboard">My Projects</Link>
      <Link href="/dashboard/saved" aria-current="page">Saved Projects</Link>
      <Link href="/settings">Settings</Link>
    </nav>
    {visible.length ? <ProjectGrid projects={visible} label="Saved projects" saveFor={project => ({
      kind: "student",
      saved: saved.savedIds.has(project.id),
      onToggleSave: async (_project, nextSaved) => {
        await saved.toggle(project.id, nextSaved);
        router.refresh();
      },
    })} /> : <div className="saved-page-empty" role="status">
      <ArchiveEmptyVisual kind="saved" />
      <h2>{projects.total > 0 ? "No saved projects on this page" : "No saved projects yet"}</h2>
      <p>Explore the archive and use the bookmark on a project to keep it here. Only currently published projects appear in your saved list.</p>
      <Link href="/discover">Discover projects</Link>
    </div>}
    {projects.totalPages > 1 && <nav className="home-pagination" aria-label="Saved project pages">
      <span>Page {projects.page} of {projects.totalPages}</span>
      <div>
        {projects.page > 1 && <Link href={projects.page === 2 ? "/dashboard/saved" : `/dashboard/saved?page=${projects.page - 1}`}>Previous</Link>}
        {projects.page < projects.totalPages && <Link href={`/dashboard/saved?page=${projects.page + 1}`}>Next</Link>}
      </div>
    </nav>}
  </div>;
}
