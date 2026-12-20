"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { deleteProject, withdrawProject } from "@/app/actions/project-revisions";

/** "Withdraw from archive" for a published project; the server rechecks every condition. */
export function WithdrawProjectAction({ projectId, title }: { projectId: string; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  return <div className="project-status-start">
    <button className="editor-secondary" type="button" onClick={() => { setError(""); setOpen(true); }}>Withdraw from Archive</button>
    {error && <p className="project-status-error" role="alert">{error}</p>}
    <ConfirmDialog open={open} onOpenChange={setOpen} confirmLabel="Withdraw project"
      title="Withdraw this project?"
      description={`"${title}" will be removed from the public archive straight away, including search and saved lists. It becomes a private draft you can edit or delete. To publish it again, submit it for review.`}
      onConfirm={async () => {
        try {
          const result = await withdrawProject(projectId);
          if (!result.ok) { setError(result.message); router.refresh(); return; }
          if (result.revisionId) router.push(`/dashboard/projects/${projectId}?withdrawn=1`);
          else { setError(result.message ?? ""); router.refresh(); }
        } catch {
          setError("Could not confirm the change. Refresh project status to check whether it was withdrawn.");
          router.refresh();
        }
      }} />
  </div>;
}

/** Delete for a project that is not public. */
export function DeleteProjectAction({ projectId, title, label, keepsHistory }: {
  projectId: string; title: string; label: string; keepsHistory: boolean;
}) {
  const router = useRouter();
  const { announce } = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  return <div className="project-status-start">
    <button className="editor-danger" type="button" onClick={() => { setError(""); setOpen(true); }}>{label}</button>
    {error && <p className="project-status-error" role="alert">{error}</p>}
    <ConfirmDialog open={open} onOpenChange={setOpen} destructive confirmLabel="Delete permanently"
      title={`${label}?`}
      description={`"${title}" and its draft files will be permanently deleted. This cannot be undone.${keepsHistory
        ? " Earlier submitted versions and their review decisions are kept privately by the archive team for its records."
        : ""}`}
      onConfirm={async () => {
        try {
          const result = await deleteProject(projectId);
          if (!result.ok) { setError(result.message); router.refresh(); return; }
          announce(`Deleted "${title}".`);
          router.replace("/dashboard");
        } catch {
          setError("Could not confirm the deletion. Refresh to check the project.");
          router.refresh();
        }
      }} />
  </div>;
}
