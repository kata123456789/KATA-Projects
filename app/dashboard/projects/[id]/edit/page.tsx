import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentStudentId } from "@/lib/auth/viewer";
import { isUuid, type ProjectDraft } from "@/lib/validation/project-draft";
import { ProjectEditor, type EditorStep } from "@/components/editor/ProjectEditor";
import { pdfUploadsEnabled } from "@/lib/media/pdf-config";

export const metadata: Metadata = { title: "Edit Project | Zim Science Projects Archive", robots: { index: false } };

export default async function EditProjectPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  const { id } = await params;
  const path = `/dashboard/projects/${encodeURIComponent(id)}/edit`;
  const userId = await getCurrentStudentId();
  if (!userId) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (!isUuid(id)) notFound();
  const client = await createSupabaseServerClient();
  // Independent reads run together. Revisions are only used once ownership is confirmed.
  const [{ data: project, error: projectError }, { data: revisions, error: revisionError }, { data: categories, error: categoryError }] = await Promise.all([
    client.from("projects").select("id").eq("id", id).eq("owner_id", userId).maybeSingle(),
    client.from("project_revisions")
      .select("id,status,title,category_id,project_year,summary,problem_statement,objectives,methodology,results,conclusion,references_text,tags,updated_at")
      .eq("project_id", id).order("revision_no", { ascending: false }).limit(2),
    client.from("categories").select("id,name").eq("is_active", true).order("display_order").order("name"),
  ]);
  if (projectError || !project) notFound();
  if (revisionError || !revisions?.length) notFound();
  const revision = revisions[0];
  if (revision.status !== "draft") {
    return <div className="editor-start"><h1>This version is read only</h1><p>A submitted or approved revision cannot be edited. Open project status to review feedback or start a new version when available.</p><a className="editor-back-link" href={`/dashboard/projects/${id}`}>← Project Status</a></div>;
  }
  if (categoryError) throw new Error("Could not load categories.");
  const initial: ProjectDraft = {
    title: revision.title, category_id: revision.category_id ?? "",
    project_year: revision.project_year?.toString() ?? "", summary: revision.summary,
    problem_statement: revision.problem_statement, objectives: revision.objectives,
    methodology: revision.methodology, results: revision.results, conclusion: revision.conclusion,
    references_text: revision.references_text ?? "", tags: revision.tags ?? [],
  };
  const query = await searchParams;
  const step: EditorStep = query.step === "research" || query.step === "media" || query.step === "review" ? query.step : "overview";
  return <ProjectEditor projectId={id} revisionId={revision.id} updatedAt={revision.updated_at}
    initial={initial} categories={categories ?? []} initialStep={step} pdfUploadsEnabled={pdfUploadsEnabled()} />;
}
