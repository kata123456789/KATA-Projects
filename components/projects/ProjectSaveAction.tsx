"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toggleSavedProject } from "@/app/actions/saved-projects";
import { loginReturnHref } from "@/lib/auth/return-path";

export function ProjectSaveAction({ projectId, title, signedIn, initiallySaved }: { projectId: string; title: string; signedIn: boolean; initiallySaved: boolean }) {
  const [saved, setSaved] = useState(initiallySaved);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function toggle() {
    if (!signedIn) {
      router.push(loginReturnHref(`${window.location.pathname}${window.location.search}`));
      return;
    }
    if (pending) return;
    const nextSaved = !saved;
    // Optimistic: flip immediately, roll back only if the server refuses.
    setSaved(nextSaved);
    setPending(true);
    setMessage(nextSaved ? "Saved to your projects." : "Removed from saved projects.");
    try {
      await toggleSavedProject(projectId, nextSaved);
    } catch {
      setSaved(!nextSaved);
      setMessage("Could not update saved projects. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return <div className="project-detail-save-wrap">
    <button type="button" className="project-detail-save" aria-label={saved ? `Remove ${title} from saved projects` : `Save ${title} to saved projects`} aria-pressed={saved} onClick={() => void toggle()}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M6 3.5h12v17l-6-4-6 4z" /></svg>
      {saved ? "Saved" : "Save project"}
    </button>
    <span className="project-detail-save-status" role="status" aria-live="polite">{message}</span>
  </div>;
}
