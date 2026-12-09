"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Decision = "approved" | "changes_requested" | "rejected";
const labels: Record<Decision, string> = {
  approved: "Approve", changes_requested: "Request Changes", rejected: "Reject",
};

export function ReviewDecisionPanel({ revisionId, pending, previous }: {
  revisionId: string;
  pending: boolean;
  previous: { decision: string; feedback: string | null; reviewedAt: string } | null;
}) {
  const router = useRouter();
  const [choice, setChoice] = useState<Decision | null>(null);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [done, setDone] = useState(false);
  const inFlight = useRef(false);
  const reasonValid = feedback.trim().length >= 10 && /[a-z].*[a-z].*[a-z]/i.test(feedback);

  async function submit() {
    if (!choice || inFlight.current || done || (choice !== "approved" && !reasonValid)) return;
    inFlight.current = true;
    setBusy(true);
    setMessage("");
    setMessageError(false);
    try {
      const response = await fetch(`/api/admin/reviews/${encodeURIComponent(revisionId)}/decision`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision: choice, feedback: feedback.trim() }),
      });
      const result = await response.json() as { ok?: boolean; message?: string; error?: string };
      if (!response.ok || !result.ok) {
        setMessageError(true);
        setMessage(response.status === 409 ? "This review was already decided. The queue is refreshing." : result.error ?? "The decision could not be saved.");
        if (response.status === 409) router.refresh();
        return;
      }
      setMessage(result.message ?? "Review saved.");
      setDone(true);
      setChoice(null);
      router.refresh();
    } catch {
      setMessageError(true);
      setMessage("The decision could not be confirmed. Refresh to check the current status.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <section className="admin-decision-panel" aria-labelledby="review-decision-title" aria-busy={busy}>
    <h2 id="review-decision-title">Review decision</h2>
    {previous ? <div className="admin-decision-history">
      <p><strong>Decision recorded:</strong> {labels[previous.decision as Decision] ?? previous.decision}</p>
      {previous.feedback && <p><strong>Feedback:</strong> {previous.feedback}</p>}
      <p>No further decision can be made on this revision.</p>
    </div> : !pending || done ? <p>This revision is no longer awaiting a decision.</p> : <>
      <p>Decide on this exact submitted version. The student’s submitted text remains unchanged.</p>
      <div className="admin-decision-actions">
        <button type="button" className="admin-decision-approve" onClick={() => { setChoice("approved"); setMessage(""); }} disabled={busy}>Approve</button>
        <button type="button" onClick={() => { setChoice("changes_requested"); setMessage(""); }} disabled={busy}>Request Changes</button>
        <button type="button" className="admin-decision-reject" onClick={() => { setChoice("rejected"); setMessage(""); }} disabled={busy}>Reject</button>
      </div>
      {choice && <div className="admin-decision-confirm" role="group" aria-label={`Confirm ${labels[choice]}`}>
        <h3>Confirm {labels[choice]}</h3>
        <p>{choice === "approved" ? "This revision will replace the public version immediately. Check its content and files before confirming."
          : choice === "changes_requested" ? "The student will see your reason and can submit a new version. Any earlier public version stays visible."
            : "This version will be rejected. The student will see your reason. Any earlier public version stays visible."}</p>
        <label htmlFor="review-feedback">{choice === "approved" ? "Optional feedback" : "Reason for the student (required)"}</label>
        <textarea id="review-feedback" value={feedback} onChange={event => setFeedback(event.target.value)} maxLength={4000} rows={4} disabled={busy} required={choice !== "approved"} aria-describedby={choice !== "approved" ? "review-feedback-hint" : undefined} />
        {choice !== "approved" && <p id="review-feedback-hint" className="admin-decision-hint">Give a specific, actionable reason of at least 10 characters.</p>}
        <div className="admin-decision-confirm-actions">
          <button type="button" className="admin-decision-approve" onClick={submit} disabled={busy || (choice !== "approved" && !reasonValid)}>
            {busy ? "Saving…" : `Confirm ${labels[choice]}`}
          </button>
          <button type="button" onClick={() => setChoice(null)} disabled={busy}>Cancel</button>
        </div>
      </div>}
    </>}
    {message && <p className="admin-decision-message" role={messageError ? "alert" : "status"}>{message}</p>}
  </section>;
}
