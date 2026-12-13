import { notFound } from "next/navigation";
import { ProjectEditor, type EditorStep } from "@/components/editor/ProjectEditor";
import { emptyProjectDraft } from "@/lib/validation/project-draft";
import { pdfUploadsEnabled } from "@/lib/media/pdf-config";

export default async function EditorDevelopmentPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { step: requestedStep } = await searchParams;
  const step: EditorStep = requestedStep === "research" || requestedStep === "media" || requestedStep === "review" ? requestedStep : "overview";
  return <ProjectEditor projectId="aaaaaaaa-0000-4000-8000-000000000001"
    revisionId="bbbbbbbb-0000-4000-8000-000000000001" updatedAt="2026-10-22T00:00:00Z"
    initial={emptyProjectDraft} categories={[{ id: "cccccccc-0000-4000-8000-000000000001", name: "Biology" }]} initialStep={step} pdfUploadsEnabled={pdfUploadsEnabled()} />;
}
