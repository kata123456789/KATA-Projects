import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DiscoverBrowse } from "@/components/browse/DiscoverBrowse";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getActivePublicCategories, getPublicProjects, getPublicProjectYears } from "@/lib/data/public";
import { parsePublicProjectFilters } from "@/lib/data/public-input";
import { getSavedIdsAmong } from "@/lib/data/saved";

type Props = PageProps<"/categories/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getActivePublicCategories()).find(item => item.slug === slug);
  return { title: category ? `${category.name} projects | Zim Science Projects Archive` : "Category not found | Zim Science Projects Archive" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const filters = { ...parsePublicProjectFilters(query), categories: [slug] };
  // Run every lookup at once instead of category → then the rest; an unknown slug simply wastes one public query before 404.
  const [categories, years, viewer, projects] = await Promise.all([
    getActivePublicCategories(), getPublicProjectYears(), getCurrentViewer(), getPublicProjects(filters),
  ]);
  const category = categories.find(item => item.slug === slug);
  if (!category) notFound();
  const availableYears = new Set(years.map(option => option.year));
  const visibleYears = [...years.map(option => ({ year: option.year })),
    ...filters.years.filter(year => !availableYears.has(year)).map(year => ({ year }))]
    .sort((a, b) => b.year - a.year);

  const savedIds = viewer.signedIn ? await getSavedIdsAmong(projects.items.map(project => project.id)) : [];

  return <div className="discover-browse">
    <DiscoverBrowse key={JSON.stringify(filters)} filters={filters} projects={projects} categories={[category]} years={visibleYears}
      signedIn={viewer.signedIn} savedIds={savedIds}
      publishHref={viewer.signedIn ? "/dashboard/projects/new" : "/login?next=/dashboard/projects/new"}
      fixedCategory={category.slug} categoryName={category.name} />
  </div>;
}
