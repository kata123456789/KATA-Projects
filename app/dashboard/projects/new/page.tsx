import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { NewProjectStart } from "@/components/editor/NewProjectStart";

export const metadata: Metadata = { title: "Create Project | Zim Science Projects Archive", robots: { index: false } };

export default async function NewProjectPage() {
  const viewer = await getCurrentViewer();
  if (!viewer.signedIn) redirect("/login?next=/dashboard/projects/new");
  return <NewProjectStart />;
}
