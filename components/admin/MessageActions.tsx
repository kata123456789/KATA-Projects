"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { trapDialogFocus } from "@/components/ui/dialog-focus";

export function MessageActions({ id, status, sender }: { id: string; status: "open" | "handled"; sender: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState<"status" | "delete" | null>(null);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  async function send(method: "PATCH" | "DELETE") {
    if (busy || done) return;
    setBusy(method === "PATCH" ? "status" : "delete"); setMessage("");
    try {
      const response = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
        method, headers: { "Content-Type": "application/json" },
        body: method === "PATCH" ? JSON.stringify({ status: status === "open" ? "handled" : "open" }) : undefined,
      });
      const result = await response.json().catch(() => ({})) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) { setMessage(result.error ?? "The change could not be saved."); return; }
      setDone(true); dialog.current?.close();
      setMessage(method === "DELETE" ? "Message deleted." : status === "open" ? "Marked as handled." : "Moved back to Open.");
      router.refresh();
    } catch { setMessage("Could not confirm the change. Refresh to check."); }
    finally { setBusy(null); }
  }

  return <div className="admin-report-actions">
    <button type="button" onClick={() => send("PATCH")} disabled={busy !== null || done}>
      {busy === "status" ? "Saving…" : status === "open" ? "Mark handled" : "Reopen"}
    </button>
    <button type="button" className="admin-text-action" onClick={() => dialog.current?.showModal()} disabled={busy !== null || done}>Delete</button>
    {message && <span role={done ? "status" : "alert"}>{message}</span>}
    <dialog ref={dialog} className="report-dialog" aria-labelledby={`delete-message-${id}`} onKeyDown={trapDialogFocus} onCancel={event => { if (busy) event.preventDefault(); }}>
      <div className="report-dialog-heading"><h2 id={`delete-message-${id}`}>Delete message</h2>
        <button type="button" className="report-dialog-close" aria-label="Close confirmation" onClick={() => dialog.current?.close()} disabled={busy !== null}>×</button></div>
      <p>The message from <strong>{sender}</strong> will be permanently deleted. Use this for spam, or when the sender asks for their data to be removed. The audit log keeps only the date and topic.</p>
      <div className="report-dialog-actions"><button type="button" onClick={() => dialog.current?.close()} disabled={busy !== null}>Cancel</button>
        <button type="button" className="report-dialog-submit" onClick={() => send("DELETE")} disabled={busy !== null}>{busy === "delete" ? "Deleting…" : "Delete permanently"}</button></div>
      {message && !done && <p role="alert" className="report-dialog-error">{message}</p>}
    </dialog>
  </div>;
}
