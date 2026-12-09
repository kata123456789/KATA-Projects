import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { isUuid } from "@/lib/validation/project-draft";
import { getOwnedProjectPreview } from "@/lib/data/project-preview";
import { ProjectPreview } from "@/components/editor/ProjectPreview";

export const metadata: Metadata = { title: "Private Project Preview | Zim Science Projects Archive", robots: { index: false, follow: false } };

export default async function PreviewProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const path = `/dashboard/projects/${encodeURIComponent(id)}/preview`;
  const viewer = await getCurrentViewer();
  if (!viewer.signedIn) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (!isUuid(id)) notFound();
  const client = await createSupabaseServerClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect(`/login?next=${encodeURIComponent(path)}`);
  const data = await getOwnedProjectPreview(id, user.id);
  if (!data) notFound();
  return <ProjectPreview data={data} />;
}
