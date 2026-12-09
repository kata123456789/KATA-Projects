"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { submitProjectRevision } from "@/app/actions/project-submission";
import { ProjectDetail } from "@/components/projects/ProjectDetail";
import type { PreviewData } from "@/lib/data/project-preview";
import type { DraftField } from "@/lib/validation/project-draft";

type IssueKey = DraftField | "media" | "author_byline" | "originality";
const checklist: { label: string; fields: IssueKey[]; step: string }[] = [
  { label: "Title, active category, completion year and summary", fields: ["title", "category_id", "project_year", "summary"], step: "overview" },
  { label: "Problem, objectives, methodology, results and conclusion", fields: ["problem_statement", "objectives", "methodology", "results", "conclusion"], step: "research" },
  { label: "All attached media accepted (images and PDF are optional)", fields: ["media"], step: "media" },
  { label: "Public author display preference", fields: ["author_byline"], step: "review" },
  { label: "Originality and collaborator credit assertion", fields: ["originality"], step: "review" },
];

export function ProjectPreview({ data }: { data: PreviewData }) {
  const router = useRouter();
  const [choice, setChoice] = useState<"profile" | "anonymous" | "custom">(
    data.authorByline && data.authorByline !== data.displayName && data.authorByline !== "Student Author" ? "custom" :
      data.authorByline === "Student Author" ? "anonymous" : "profile",
  );
  const [customName, setCustomName] = useState(data.authorByline && data.authorByline !== "Student Author" && data.authorByline !== data.displayName ? data.authorByline : "");
  const [attested, setAttested] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const busy = useRef(false);
  const completed = useRef(false);
  const root = `/dashboard/projects/${data.project.id}`;
  const editable = data.status === "draft";
  const inReview = data.status === "pending_review";
  const byline = choice === "profile" ? data.displayName : choice === "anonymous" ? "Student Author" : customName.trim();
  const errors: Record<string, string> = { ...data.errors, ...(data.mediaIssue ? { media: data.mediaIssue } : {}), ...serverErrors };
  if (choice === "custom" && (!byline || byline.length > 80)) errors.author_byline = "Enter a public name of 1–80 characters.";
  if (!attested && editable) errors.originality = "Confirm originality and credit before submission.";
  const ready = editable && Object.keys(errors).length === 0;
  const previewProject = { ...data.project, authorByline: editable ? byline || "Student Author" : data.project.authorByline };

  function clearError(field: string) {
    setServerErrors(current => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function submit() {
    if (busy.current || completed.current || !ready) return;
    busy.current = true;
    setPending(true);
    setMessage("");
    try {
      const result = await submitProjectRevision(data.project.id, data.revisionId, byline, attested);
      if (result.ok) {
        completed.current = true;
        router.replace(root + "?submitted=1");
        return;
      }
      setServerErrors(result.errors ?? {});
      setMessage(result.message);
      setConfirming(false);
      if (result.conflict) router.refresh();
    } catch {
      setMessage("The submission could not be confirmed. Refresh status before trying again.");
      setConfirming(false);
    } finally {
      if (!completed.current) {
        busy.current = false;
        setPending(false);
      }
    }
  }

  return <div>
    <div className="preview-banner">
      <div><strong>{editable ? "Private Draft Preview · Not public yet" : inReview ? "Private Submitted Preview · Under review" : "Private Revision Preview · Read only"}</strong>
        <p>{editable ? "Only you can see this saved draft. It will become public only if an administrator approves it." : inReview ? "This version is read only. Your submission is not public while review is pending." : "This revision is read only. Project status shows whether an approved version is public."}</p></div>
      <div className="preview-banner-actions">
        {editable && <Link href={`${root}/edit?step=review`}>Back to Edit</Link>}
        <Link href={root}>Project Status</Link>
      </div>
    </div>
    <ProjectDetail project={previewProject} privatePreview />
    {editable && <section className="preview-submit" aria-labelledby="preview-submit-title">
      <h2 id="preview-submit-title">Final submission checklist</h2>
      <p>Review the saved version above. Attached images and a PDF report are optional; any files you do attach must be accepted.</p>
      {message && <p className="editor-message editor-message-error" role="alert">{message}</p>}
      <ul className="preview-checklist">
        {checklist.map(item => {
          const problems = item.fields.flatMap(field => errors[field] ? [{ field, message: errors[field] }] : []);
          return <li key={item.label}>
            <span aria-hidden="true">{problems.length ? "○" : "✓"}</span>
            <div><strong>{item.label}</strong>{problems.map(problem => <p key={problem.field} className="preview-check-error">{problem.message}</p>)}</div>
            {problems.length > 0 && item.step !== "review" && <Link href={`${root}/edit?step=${item.step}`}>Edit {item.step}</Link>}
          </li>;
        })}
      </ul>
      {data.mediaStatuses.length > 0 && <p className="preview-media-status">Attached media: {data.mediaStatuses.map(item => `${item.name} (${item.status})`).join(", ")}</p>}
      <fieldset className="preview-author"><legend>How should your author name appear publicly if approved?</legend>
        <label><input type="radio" name="author-choice" checked={choice === "profile"} onChange={() => { setChoice("profile"); clearError("author_byline"); }} /> Use my profile name ({data.displayName})</label>
        <label><input type="radio" name="author-choice" checked={choice === "anonymous"} onChange={() => { setChoice("anonymous"); clearError("author_byline"); }} /> Show “Student Author”</label>
        <label><input type="radio" name="author-choice" checked={choice === "custom"} onChange={() => { setChoice("custom"); clearError("author_byline"); }} /> Use another public name</label>
        {choice === "custom" && <input className="preview-name-input" value={customName} maxLength={80} onChange={event => { setCustomName(event.target.value); clearError("author_byline"); }} aria-label="Public author name" placeholder="Public name or pseudonym" />}
      </fieldset>
      <label className="preview-attestation"><input type="checkbox" checked={attested} onChange={event => { setAttested(event.target.checked); clearError("originality"); }} /> <span>I confirm this is my own work, or I have credited collaborators and sources.</span></label>
      <p className="preview-review-notice">Submitting sends this saved version to an administrator for review. It cannot be edited while under review, and submission does not publish it.</p>
      {!confirming ? <button className="editor-primary" type="button" onClick={() => setConfirming(true)} disabled={!ready || pending}>Submit for Review</button> :
        <div className="preview-confirm" role="group" aria-label="Confirm submission">
          <strong>Submit this version for review?</strong>
          <p>After submission, this revision is locked until you create a new version in a later step.</p>
          <div><button className="editor-secondary" type="button" onClick={() => setConfirming(false)} disabled={pending}>Cancel</button>
            <button className="editor-primary" type="button" onClick={() => void submit()} disabled={pending || !ready}>{pending ? "Submitting…" : "Confirm Submission"}</button></div>
        </div>}
    </section>}
  </div>;
}
