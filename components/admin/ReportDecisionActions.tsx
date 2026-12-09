"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ReportDecisionActions({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  async function decide(decision: "resolved" | "dismissed") {
    if (busy || done) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/reports/${encodeURIComponent(id)}/resolve`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision }),
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) { setMessage(result.error ?? "Decision could not be saved."); return; }
      setDone(true);
      setMessage(decision === "resolved" ? "Report resolved." : "Report dismissed.");
      router.refresh();
    } catch { setMessage("Could not confirm the decision. Refresh to check its status."); }
    finally { setBusy(false); }
  }
  return <div className="admin-report-actions">
    <button type="button" onClick={() => decide("resolved")} disabled={busy || done}>{busy ? "Saving…" : "Resolve"}</button>
    <button type="button" onClick={() => decide("dismissed")} disabled={busy || done}>Dismiss</button>
    {message && <span role={done ? "status" : "alert"}>{message}</span>}
  </div>;
}
