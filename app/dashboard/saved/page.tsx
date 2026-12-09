import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SavedProjects } from "@/components/browse/SavedProjects";
import { getCurrentStudentId } from "@/lib/auth/viewer";
import { getSavedPublicProjects, parseSavedPage } from "@/lib/data/saved";

export const metadata: Metadata = { title: "Saved Projects | Zim Science Projects Archive", robots: { index: false } };

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const userId = await getCurrentStudentId();
  if (!userId) redirect("/login?next=/dashboard/saved");
  const page = parseSavedPage((await searchParams).page);
  const projects = await getSavedPublicProjects(userId, page);
  return <SavedProjects key={`${page}:${projects.items.map(item => item.id).join(",")}`} projects={projects} />;
}
