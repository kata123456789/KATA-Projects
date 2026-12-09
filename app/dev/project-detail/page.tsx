import { notFound } from "next/navigation";
import { ProjectDetail } from "@/components/projects/ProjectDetail";
import { ProjectPreview } from "@/components/editor/ProjectPreview";
import { projectDetailFixture } from "@/tests/fixtures/project-detail";

export default async function ProjectDetailPreview({ searchParams }: { searchParams: Promise<{ variant?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { variant } = await searchParams;
  if (variant === "draft") {
    const project = projectDetailFixture();
    return <ProjectPreview data={{ project, revisionId: "bbbbbbbb-0000-4000-8000-000000000001",
      revisionNo: 1, status: "draft", submittedAt: null, displayName: "Student Author",
      authorByline: null, errors: { title: "Check your title before submission." },
      mediaIssue: null, mediaStatuses: [], publishedRevisionId: null,
      publicationState: "not_published" }} />;
  }
  const selected = variant === "no-photo" || variant === "minimal" ? variant : "approved";
  return <ProjectDetail project={projectDetailFixture(selected)} />;
}
