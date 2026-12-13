import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudentAreaShell } from "@/components/layout/StudentAreaNav";
import { SavedProjects } from "@/components/browse/SavedProjects";
import { getCurrentStudentId } from "@/lib/auth/viewer";
import { getStudentDisplayName } from "@/lib/data/student";
import { getSavedPublicProjects, parseSavedPage } from "@/lib/data/saved";

export const metadata: Metadata = { title: "Saved Projects | Zim Science Projects Archive", robots: { index: false } };

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const userId = await getCurrentStudentId();
  if (!userId) redirect("/login?next=/dashboard/saved");
  const page = parseSavedPage((await searchParams).page);
  const [projects, displayName] = await Promise.all([getSavedPublicProjects(userId, page), getStudentDisplayName(userId)]);
  return <StudentAreaShell current="/dashboard/saved" displayName={displayName} title="Saved Projects" description="Return to the published projects you’ve saved.">
    <SavedProjects key={`${page}:${projects.items.map(item => item.id).join(",")}`} projects={projects} />
  </StudentAreaShell>;
}
