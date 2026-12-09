"use client";

import Link from "next/link";
import { useSavedProjects } from "./useSavedProjects";
import type { PublicCategory, PublicProjectPage } from "@/lib/data/public";
import type { PublicProjectFilters } from "@/lib/data/public-input";
import { BrowseLayout } from "./BrowseLayout";
import { ProjectGrid } from "./ProjectGrid";
import { ProjectShowMore } from "./ProjectShowMore";
import { useProjectShowMore } from "./useProjectShowMore";
import { useBrowseUrlFilters } from "./useBrowseUrlFilters";
import { ArchiveEmptyVisual } from "@/components/ui/ArchiveEmptyVisual";

export function DiscoverBrowse({ filters, projects, categories, years, signedIn, savedIds, publishHref, fixedCategory, categoryName }: {
  filters: PublicProjectFilters;
  projects: PublicProjectPage;
  categories: PublicCategory[];
  years: Array<{ year: number; projectCount?: number }>;
  signedIn: boolean;
  savedIds: string[];
  publishHref: string;
  fixedCategory?: string;
  categoryName?: string;
}) {
  const [, updateUrl, pending] = useBrowseUrlFilters();
  const onChange = (next: PublicProjectFilters) => updateUrl(fixedCategory
    ? { ...next, categories: [fixedCategory] } : next);
  const saved = useSavedProjects(savedIds);
  const more = useProjectShowMore(projects, filters, saved.mergeIds);
  const hasFilters = Boolean(filters.q || (!fixedCategory && filters.categories.length) || filters.years.length);
  const resultLabel = `${projects.total} ${projects.total === 1 ? "Project" : "Projects"}`;

  return <BrowseLayout title={categoryName ?? "Discover"} status={pending ? "Updating projects…" : resultLabel} filters={filters} categories={categories} years={years} onChange={onChange} fixedCategory={fixedCategory} defaultSidebarOpen={Boolean(fixedCategory)}>
    {/* While a filter change loads, keep the current results visible (dimmed) rather
        than swapping them for a skeleton; only an empty result set shows one. */}
    {pending && !more.items.length ? <ProjectGrid projects={[]} saveFor={() => ({ kind: "guest" })} loading loadingCount={6} /> : more.items.length ? <div className="browse-results-body" data-stale={pending || undefined} aria-busy={pending || undefined} inert={pending || undefined}>
      <ProjectGrid projects={more.items} label={categoryName ? `${categoryName} projects` : "Projects"} showCategory={Boolean(fixedCategory)} saveFor={project => signedIn ? {
        kind: "student",
        saved: saved.savedIds.has(project.id),
        onToggleSave: (_project, nextSaved) => saved.toggle(project.id, nextSaved),
      } : { kind: "guest" }} />
      <ProjectShowMore shown={more.items.length} total={more.total} hasMore={more.hasMore} loading={more.loading} error={more.error} onClick={more.showMore} />
    </div> : <div className="home-empty">
      <ArchiveEmptyVisual kind={hasFilters ? "search" : "archive"} />
      <h2>{hasFilters ? "No projects match these filters" : projects.total > 0 ? "No projects on this page" : fixedCategory ? `No ${categoryName ?? "category"} projects published yet` : "No projects published yet"}</h2>
      <p>{hasFilters ? fixedCategory ? `Try another search or year within ${categoryName ?? "this category"}.` : "Try another search, category, or year." : projects.total > 0 ? "Go back to the first page to continue browsing." : "The archive is ready for student discoveries. Share a project to help it grow."}</p>
      {hasFilters ? <button type="button" onClick={() => onChange({ q: "", categories: fixedCategory ? [fixedCategory] : [], years: [], sort: "latest", page: 1 })}>Clear filters</button> : projects.total > 0 ? <button type="button" onClick={() => onChange({ ...filters, page: 1 })}>First page</button> : <Link href={publishHref}>Publish a Project</Link>}
    </div>}
  </BrowseLayout>;
}
