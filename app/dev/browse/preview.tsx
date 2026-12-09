"use client";

import { useState } from "react";
import { BrowseLayout } from "@/components/browse/BrowseLayout";
import { ProjectGrid } from "@/components/browse/ProjectGrid";
import { useBrowseUrlFilters } from "@/components/browse/useBrowseUrlFilters";
import type { PublicProjectCard } from "@/lib/data/public";

const categories = [
  { slug: "biology", name: "Biology" },
  { slug: "chemistry", name: "Chemistry" },
  { slug: "physics", name: "Physics" },
];
const years = [{ year: 2026 }, { year: 2025 }, { year: 2024 }];
const projects: PublicProjectCard[] = Array.from({ length: 12 }, (_, index) => ({
  id: `preview-${index + 1}`,
  slug: `preview-${index + 1}`,
  title: index === 0 ? "Project title preview with a longer second line" : `Project card preview ${index + 1}`,
  summary: "A sample summary shows how two lines of actual project text will fit within this card.",
  category: categories[index % categories.length],
  projectYear: years[index % years.length].year,
  authorByline: null,
  publishedAt: new Date(Date.UTC(2026, 9, 1 - index)).toISOString(),
  cover: index === 2 ? null : { id: `preview-cover-${index}`, url: "/dev/project-cover.svg", type: "image", mimeType: "image/svg+xml", alt: "Development cover preview", isCover: true },
}));

export function BrowsePreview() {
  const [filters, onChange] = useBrowseUrlFilters();
  const [saved, setSaved] = useState<string[]>([]);
  const visible = projects.filter(project =>
    (!filters.q || `${project.title} ${project.summary}`.toLowerCase().includes(filters.q.toLowerCase())) &&
    (!filters.categories.length || filters.categories.includes(project.category.slug)) &&
    (!filters.years.length || filters.years.includes(project.projectYear))
  ).sort((a, b) => filters.sort === "title-asc" ? a.title.localeCompare(b.title) : filters.sort === "oldest" ? a.publishedAt.localeCompare(b.publishedAt) : b.publishedAt.localeCompare(a.publishedAt));

  return <div className="mx-auto max-w-[1512px] px-5 py-10 sm:px-8 wide:px-[50px]">
    <h1 className="mb-2 text-3xl font-semibold">Browse component preview</h1>
    <p className="mb-8 text-sm text-muted-foreground">Development only. Sample cards and bookmarks are local to this preview. URL controls and responsive layout use the shared components.</p>
    <BrowseLayout filters={filters} categories={categories} years={years} onChange={onChange}>
      <p role="status" className="mb-4 text-sm">Showing {visible.length} preview cards</p>
      <ProjectGrid projects={visible} saveFor={project => ({ kind: "student", saved: saved.includes(project.id), onToggleSave: async (_project, nextSaved) => setSaved(current => nextSaved ? [...current, project.id] : current.filter(id => id !== project.id)) })} />
    </BrowseLayout>
  </div>;
}
