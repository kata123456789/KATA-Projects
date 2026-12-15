import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StudentAreaShell } from "@/components/layout/StudentAreaNav";
import { SavedProjects } from "@/components/browse/SavedProjects";
import { getCurrentStudentId } from "@/lib/auth/viewer";
import { getSavedPublicProjects, parseSavedPage } from "@/lib/data/saved";

export const metadata: Metadata = { title: "Saved Projects | Zim Science Projects Archive", robots: { index: false } };

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const userId = await getCurrentStudentId();
  if (!userId) redirect("/login?next=/dashboard/saved");
  const page = parseSavedPage((await searchParams).page);
  const projects = await getSavedPublicProjects(userId, page);
  const description = projects.total > 0
    ? `${projects.total} saved ${projects.total === 1 ? "project" : "projects"} · Most recently saved first`
    : "Published projects you bookmark will appear here.";
  return <StudentAreaShell title="Saved" description={description}
    action={projects.total > 0 && <Link className="workspace-secondary" href="/discover">Discover more</Link>}>
    <SavedProjects key={`${page}:${projects.items.map(item => item.id).join(",")}`} projects={projects} />
  </StudentAreaShell>;
}
