"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createProjectDraft } from "@/app/actions/project-drafts";

const REQUEST_KEY = "zim-new-project-request";

/** `loading` renders the same page with the panel inert (not dimmed, so nothing shifts when it goes live), as the route's loading state. */
export function NewProjectStart({ loading = false }: { loading?: boolean }) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    if (inFlight.current) return;
    inFlight.current = true;
    setCreating(true);
    setError("");
    let key = sessionStorage.getItem(REQUEST_KEY);
    if (!key) {
      key = crypto.randomUUID();
      sessionStorage.setItem(REQUEST_KEY, key);
    }
    // On success the button keeps saying "Creating draft…" until the editor replaces this page;
    // resetting it while the editor loads made the click look as if nothing had happened.
    let navigating = false;
    try {
      const result = await createProjectDraft(key);
      if (!result.ok) { setError(result.message); return; }
      navigating = true;
      router.replace(`/dashboard/projects/${result.projectId}/edit`);
    } catch {
      setError("Connection interrupted. Try again; the same draft will be reused.");
    } finally {
      if (!navigating) {
        inFlight.current = false;
        setCreating(false);
      }
    }
  }

  return <div className="editor-start" aria-busy={loading || undefined}>
    <Link className="editor-back-link" href="/dashboard">← My Projects</Link>
    <h1>Publish a Project</h1>
    <p>Document your science fair project for others to learn from. Start with an empty private draft and save as you go.</p>
    <div className="editor-start-panel" inert={loading}>
      <ol className="editor-start-steps"><li>1 Overview</li><li>2 Research</li><li>3 Media</li><li>4 Review</li></ol>
      {error && <p className="editor-message editor-message-error" role="alert">{error}</p>}
      <button className="editor-primary" onClick={start} disabled={creating}>{creating ? "Creating draft…" : "Create private draft"}</button>
    </div>
  </div>;
}
