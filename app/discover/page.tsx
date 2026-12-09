import type { Metadata } from "next";
import { DiscoverBrowse } from "@/components/browse/DiscoverBrowse";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getActivePublicCategories, getPublicProjects, getPublicProjectYears } from "@/lib/data/public";
import { parsePublicProjectFilters } from "@/lib/data/public-input";
import { getSavedIdsAmong } from "@/lib/data/saved";

export const metadata: Metadata = { title: "Discover projects | Zim Science Projects Archive" };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function DiscoverPage({ searchParams }: { searchParams: SearchParams }) {
  const requested = parsePublicProjectFilters(await searchParams);
  // getPublicProjects drops unknown categories itself, using the same cached list.
  const [categories, years, viewer, projects] = await Promise.all([
    getActivePublicCategories(), getPublicProjectYears(), getCurrentViewer(), getPublicProjects(requested),
  ]);
  const known = new Set(categories.map(category => category.slug));
  const filters = { ...requested, categories: requested.categories.filter(slug => known.has(slug)) };
  const availableYears = new Set(years.map(option => option.year));
  const visibleYears = [...years, ...filters.years.filter(year => !availableYears.has(year)).map(year => ({ year, projectCount: 0 }))]
    .sort((a, b) => b.year - a.year);
  const savedIds = viewer.signedIn ? await getSavedIdsAmong(projects.items.map(project => project.id)) : [];

  const publishHref = viewer.signedIn ? "/dashboard/projects/new" : "/login?next=/dashboard/projects/new";
  return <section className="discover-browse" aria-label="Discover science projects">
    <DiscoverBrowse key={JSON.stringify(filters)} filters={filters} projects={projects} categories={categories} years={visibleYears}
      signedIn={viewer.signedIn} savedIds={savedIds} publishHref={publishHref} />
  </section>;
}
