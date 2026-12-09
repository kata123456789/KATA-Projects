import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProjectDetail } from "@/components/projects/ProjectDetail";
import { SimilarProjects, SimilarProjectsSkeleton } from "@/components/projects/SimilarProjects";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getActivePublicCategories, getPublicProjectBySlug, getPublicProjects } from "@/lib/data/public";
import { parsePublicProjectFilters } from "@/lib/data/public-input";
import { getSavedIdsAmong } from "@/lib/data/saved";

type Props = PageProps<"/projects/[slug]">;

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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProjectBySlug(slug);
  if (!project) return { title: "Project not found | Zim Science Projects Archive", robots: { index: false, follow: false } };
  const url = canonicalUrl(slug);
  const approvedCoverUrl = url && project.cover
    ? new URL(project.cover.url, url).toString()
    : undefined;
  return {
    title: `${project.title} | Zim Science Projects Archive`,
    description: project.summary,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      type: "article", title: project.title, description: project.summary,
      ...(url ? { url } : {}),
      ...(approvedCoverUrl ? { images: [{ url: approvedCoverUrl, alt: project.cover?.alt || `Cover photo for ${project.title}` }] } : {}),
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  // Start the session check now; it is cached per request and shared with the layout header.
  const viewerPromise = getCurrentViewer();
  const project = await getPublicProjectBySlug(slug);
  if (!project) notFound();
  const [viewer, savedIds, categories] = await Promise.all([
    viewerPromise,
    getSavedIdsAmong([project.id]),
    getActivePublicCategories().catch(() => []),
  ]);
  // The rail only renders when the category has another public project. The (already cached)
  // category counts tell us that now, so its column is reserved and the layout never shifts.
  const categoryCount = categories.find(item => item.slug === project.category.slug)?.projectCount ?? 0;
  const similarSlot = categoryCount > 1
    ? <Suspense fallback={<SimilarProjectsSkeleton />}><SimilarRail projectId={project.id} category={project.category} signedIn={viewer.signedIn} /></Suspense>
    : undefined;
  return <ProjectDetail project={project} canonicalUrl={canonicalUrl(slug)}
    saveState={{ signedIn: viewer.signedIn, saved: savedIds.includes(project.id) }}
    similarSlot={similarSlot} />;
}

/** Same-category approved projects only, streamed after the main content. */
async function SimilarRail({ projectId, category, signedIn }: { projectId: string; category: { slug: string; name: string }; signedIn: boolean }) {
  const related = await getPublicProjects({ ...parsePublicProjectFilters({}), categories: [category.slug] })
    .then(page => page.items.filter(item => item.id !== projectId).slice(0, 2))
    .catch(() => []);
  if (!related.length) return null;
  const savedIds = signedIn ? await getSavedIdsAmong(related.map(item => item.id)).catch(() => []) : [];
  return <SimilarProjects projects={related} category={category} signedIn={signedIn} savedIds={savedIds} />;
}
