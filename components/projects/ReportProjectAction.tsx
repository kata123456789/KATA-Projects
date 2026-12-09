"use client";

import { useRef, useState } from "react";
import { REPORT_REASONS, type ReportReason } from "@/lib/validation/report";
import { trapDialogFocus } from "@/components/ui/dialog-focus";

const labels: Record<ReportReason, string> = {
  privacy: "Privacy", copyright: "Copyright", unsafe: "Unsafe content", spam: "Spam", other: "Other",
};

export function ReportProjectAction({ slug }: { slug: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason || busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(slug)}/reports`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, details, website }),
      });
      const result = await response.json() as { ok?: boolean; message?: string; error?: string };
      if (!response.ok || !result.ok) { setMessage(result.error ?? "Report could not be submitted."); return; }
      setSent(true); setMessage(result.message ?? "Report received.");
    } catch { setMessage("Report could not be submitted. Check your connection and try again."); }
    finally { setBusy(false); }
  }

  return <div className="project-detail-report-action">
    <button ref={trigger} type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">Report</button>
    <dialog ref={dialog} className="report-dialog" aria-labelledby="report-dialog-title" onKeyDown={trapDialogFocus} onCancel={event => { if (busy) event.preventDefault(); }} onClose={() => trigger.current?.focus()}>
      <form onSubmit={submit}>
        <div className="report-dialog-heading"><h2 id="report-dialog-title">Report project</h2>
          <button type="button" className="report-dialog-close" aria-label="Close report form" onClick={() => dialog.current?.close()}>×</button></div>
        {sent ? <p role="status">{message}</p> : <>
          <p>Tell archive administrators what needs review. Your report is confidential and can be sent without signing in.</p>
          <label htmlFor="report-reason">Reason</label>
          <select id="report-reason" value={reason} onChange={event => setReason(event.target.value as ReportReason)} required disabled={busy}>
            <option value="">Choose a reason</option>
            {REPORT_REASONS.map(value => <option key={value} value={value}>{labels[value]}</option>)}
          </select>
          <label htmlFor="report-details">Details {reason === "other" ? "(required)" : "(optional)"}</label>
          <textarea id="report-details" value={details} onChange={event => setDetails(event.target.value)}
            minLength={details || reason === "other" ? 10 : undefined} maxLength={2000} required={reason === "other"} rows={4} disabled={busy} aria-describedby="report-details-help" />
          <div className="report-honeypot" aria-hidden="true"><label htmlFor="report-website">Website</label>
            <input id="report-website" type="text" autoComplete="off" tabIndex={-1} value={website} onChange={event => setWebsite(event.target.value)} /></div>
          <span id="report-details-help" className="report-dialog-help">Include at least 10 characters when adding details. Do not include your contact information.</span>
          <div className="report-dialog-actions"><button type="button" onClick={() => dialog.current?.close()} disabled={busy}>Cancel</button>
            <button type="submit" className="report-dialog-submit" disabled={busy || !reason}>{busy ? "Sending…" : "Send report"}</button></div>
          {message && <p role="alert" className="report-dialog-error">{message}</p>}
        </>}
      </form>
    </dialog>
  </div>;
}
