"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startUpdatedRevision } from "@/app/actions/project-revisions";

export function StartUpdatedRevision({ projectId, label }: { projectId: string; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return <div className="project-status-start">
    <button className="editor-primary" type="button" disabled={pending} onClick={() => {
      setError("");
      startTransition(async () => {
        try {
          const result = await startUpdatedRevision(projectId);
          if (result.ok) router.push(`/dashboard/projects/${projectId}/edit`);
          else { setError(result.message); router.refresh(); }
        } catch {
          setError("Could not prepare the new version. Refresh project status before retrying.");
          router.refresh();
        }
      });
    }}>{pending ? "Preparing version…" : label}</button>
    {error && <p className="project-status-error" role="alert">{error}</p>}
  </div>;
}
