"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { trapDialogFocus } from "@/components/ui/dialog-focus";

export function UnpublishAction({ projectId, title }: { projectId: string; title: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/projects/${encodeURIComponent(projectId)}/unpublish`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }),
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) { setMessage(result.error ?? "Unpublish failed."); return; }
      setDone(true); dialog.current?.close(); router.refresh();
    } catch { setMessage("Could not confirm the change. Refresh to check the project state."); }
    finally { setBusy(false); }
  }
  return <>
    <button type="button" className="admin-text-action" onClick={() => dialog.current?.showModal()} disabled={done}>Unpublish</button>
    <dialog ref={dialog} className="report-dialog" aria-labelledby={`unpublish-title-${projectId}`} onKeyDown={trapDialogFocus}>
      <form onSubmit={submit}>
        <div className="report-dialog-heading"><h2 id={`unpublish-title-${projectId}`}>Unpublish project</h2>
          <button type="button" className="report-dialog-close" aria-label="Close confirmation" onClick={() => dialog.current?.close()} disabled={busy}>×</button></div>
        <p><strong>{title}</strong> will disappear immediately from public pages, search, counts, saved feeds, and new media requests. Its review history stays private.</p>
        <label htmlFor={`unpublish-reason-${projectId}`}>Reason for the audit trail</label>
        <textarea id={`unpublish-reason-${projectId}`} value={reason} onChange={event => setReason(event.target.value)}
          required minLength={10} maxLength={2000} rows={4} disabled={busy} />
        <div className="report-dialog-actions"><button type="button" onClick={() => dialog.current?.close()} disabled={busy}>Cancel</button>
          <button type="submit" className="report-dialog-submit" disabled={busy || reason.trim().length < 10}>{busy ? "Unpublishing…" : "Confirm unpublish"}</button></div>
        {message && <p role="alert" className="report-dialog-error">{message}</p>}
      </form>
    </dialog>
  </>;
}
