import type { Metadata } from "next";
import { ProjectDetail } from "@/components/projects/ProjectDetail";
import { SimilarProjects } from "@/components/projects/SimilarProjects";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getActivePublicCategories, getPublicProjectBySlug, getPublicProjects } from "@/lib/data/public";
import { parsePublicProjectFilters } from "@/lib/data/public-input";
import { getSavedIdsAmong } from "@/lib/data/saved";

/*
 * Shared by the full project page (/projects/[slug]) and the popup that opens over the
 * Discover and category grids (the intercepted routes under their @modal slots), so both
 * always show the same approved revision, save state and similar-projects rail.
 */

function canonicalUrl(slug: string): string | undefined {
  if (!process.env.APP_URL) return undefined;
  try {
    const origin = new URL(process.env.APP_URL);
    if (origin.protocol !== "https:" && !(process.env.NODE_ENV === "development" && origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname))) return undefined;
    return new URL(`/projects/${encodeURIComponent(slug)}`, origin.origin).toString();
  } catch {
    return undefined;
  }
}

export async function projectMetadata(slug: string): Promise<Metadata> {
  const project = await getPublicProjectBySlug(slug);
  if (!project) return { title: "Project not found | The Ambition Archive", robots: { index: false, follow: false } };
  const url = canonicalUrl(slug);
  const approvedCoverUrl = url && project.cover
    ? new URL(project.cover.url, url).toString()
    : undefined;
  return {
    title: `${project.title} | The Ambition Archive`,
    description: project.summary,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      type: "article", title: project.title, description: project.summary,
      ...(url ? { url } : {}),
      ...(approvedCoverUrl ? { images: [{ url: approvedCoverUrl, alt: project.cover?.alt || `Cover photo for ${project.title}` }] } : {}),
    },
  };
}

/** The rendered project, or null when no approved revision is public under this slug. */
export async function ProjectPageContent({ slug }: { slug: string }) {
  // Start the session check now; it is cached per request and shared with the layout header.
  const viewerPromise = getCurrentViewer();
  const project = await getPublicProjectBySlug(slug);
  if (!project) return null;
  // The similar-projects rail is fetched alongside everything else and rendered in the same pass,
  // not streamed behind a skeleton: a skeleton swapping into cards under the page's own fade-in
  // read as the page rendering twice.
  const [viewer, savedIds, related] = await Promise.all([
    viewerPromise,
    getSavedIdsAmong([project.id]),
    getRelatedProjects(project.id, project.category.slug),
  ]);
  const relatedSavedIds = viewer.signedIn && related.length
    ? await getSavedIdsAmong(related.map(item => item.id)).catch(() => [])
    : [];
  const similarSlot = related.length
    ? <SimilarProjects projects={related} category={project.category} signedIn={viewer.signedIn} savedIds={relatedSavedIds} />
    : undefined;
  return <ProjectDetail project={project} canonicalUrl={canonicalUrl(slug)}
    saveState={{ signedIn: viewer.signedIn, saved: savedIds.includes(project.id) }}
    similarSlot={similarSlot} />;
}

/** Up to two other approved projects in the same category; none when the category has no others. */
async function getRelatedProjects(projectId: string, categorySlug: string) {
  const categories = await getActivePublicCategories().catch(() => []);
  // The (cached) category counts skip the query when there is nothing else to show.
  if ((categories.find(item => item.slug === categorySlug)?.projectCount ?? 0) < 2) return [];
  return getPublicProjects({ ...parsePublicProjectFilters({}), categories: [categorySlug] })
    .then(page => page.items.filter(item => item.id !== projectId).slice(0, 2))
    .catch(() => []);
}
