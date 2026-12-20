"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { checkDraftReadiness, saveProjectDraft } from "@/app/actions/project-drafts";
import {
  parseProjectDraft, submissionErrors, type DraftErrors, type DraftField, type ProjectDraft,
} from "@/lib/validation/project-draft";
import { MediaStep } from "./MediaStep";

export type EditorStep = "overview" | "research" | "media" | "review";
/** Shared with EditorLoading so the route skeleton shows the same tabs. */
export const editorSteps: { id: EditorStep; name: string }[] = [
  { id: "overview", name: "Overview" }, { id: "research", name: "Research" },
  { id: "media", name: "Media" }, { id: "review", name: "Review" },
];
const steps = editorSteps;
const labels: Record<DraftField, string> = {
  title: "Title", category_id: "Category", project_year: "Completion Year", summary: "Summary",
  problem_statement: "Problem Statement", objectives: "Objectives", methodology: "Methodology",
  results: "Results", conclusion: "Conclusion", references_text: "References", tags: "Tags",
};
const researchFields = ["problem_statement", "objectives", "methodology", "results", "conclusion"] as const;

function fieldStep(field: DraftField): EditorStep {
  return field === "title" || field === "category_id" || field === "project_year" || field === "summary" ? "overview" : "research";
}

export function ProjectEditor({ projectId, revisionId, updatedAt, initial, categories, initialStep, pdfUploadsEnabled = false }: {
  projectId: string; revisionId: string; updatedAt: string; initial: ProjectDraft;
  categories: { id: string; name: string }[]; initialStep: EditorStep; pdfUploadsEnabled?: boolean;
}) {
  const router = useRouter();
  const storageKey = `zim-draft-${projectId}`;
  const [step, setStep] = useState<EditorStep>(initialStep);
  const [draft, setDraft] = useState<ProjectDraft>(initial);
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [message, setMessage] = useState("");
  const [checkedReadiness, setCheckedReadiness] = useState<DraftErrors | null>(null);
  const [checkingReadiness, setCheckingReadiness] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [state, setState] = useState<"saved" | "unsaved" | "saving" | "retrying" | "conflict">("saved");
  const formRef = useRef(draft);
  const savedRef = useRef(JSON.stringify(initial));
  const versionRef = useRef(updatedAt);
  const busyRef = useRef(false);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);
  const currentUrlRef = useRef("");
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A completed navigation closes the idempotent create request. If the
    // navigation never arrives, /new can safely retry the same request key.
    sessionStorage.removeItem("zim-new-project-request");
    try {
      const stored = sessionStorage.getItem(storageKey);
      if (!stored) return;
      const record: { base: string; draft: ProjectDraft } = JSON.parse(stored);
      const parsed = parseProjectDraft(record.draft);
      if (!parsed.data) return;
      formRef.current = parsed.data;
      versionRef.current = record.base;
      setDraft(parsed.data);
      setTagsText(parsed.data.tags.join(", "));
      setState(record.base === updatedAt ? "unsaved" : "conflict");
      setMessage(record.base === updatedAt
        ? "Unsaved text was restored from this tab. Save Draft to keep it on your account."
        : "A newer save exists. Your text was restored locally for copying, but this page cannot overwrite the newer version.");
    } catch { /* Invalid browser recovery data is ignored. */ }
  }, [storageKey, updatedAt]);

  useEffect(() => {
    // Keep one same-page history entry so browser Back can ask before leaving.
    currentUrlRef.current = window.location.href;
    window.history.pushState(window.history.state, "", window.location.href);
    let leaving = false;
    const browserBack = () => {
      if (leaving) return;
      const hasChanges = JSON.stringify(formRef.current) !== savedRef.current;
      if (!hasChanges || window.confirm("Leave this page with unsaved changes?")) {
        leaving = true;
        window.history.back();
      } else window.history.pushState(window.history.state, "", currentUrlRef.current);
    };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (JSON.stringify(formRef.current) !== savedRef.current) event.preventDefault();
    };
    const guardLinks = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (!link || JSON.stringify(formRef.current) === savedRef.current) return;
      if (!window.confirm("Leave this page with unsaved changes?")) event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    window.addEventListener("popstate", browserBack);
    document.addEventListener("click", guardLinks, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      window.removeEventListener("popstate", browserBack);
      document.removeEventListener("click", guardLinks, true);
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, []);

  function setValue<K extends keyof ProjectDraft>(field: K, value: ProjectDraft[K]) {
    const next = { ...formRef.current, [field]: value };
    formRef.current = next;
    setDraft(next);
    setErrors(current => ({ ...current, [field]: undefined }));
    setCheckedReadiness(null);
    setMessage("");
    if (state !== "conflict") setState("unsaved");
    try { sessionStorage.setItem(storageKey, JSON.stringify({ base: versionRef.current, draft: next })); } catch { /* The form remains in memory. */ }
  }

  const save = useCallback(async (): Promise<boolean> => {
    if (busyRef.current || state === "conflict") return false;
    if (retryRef.current) clearTimeout(retryRef.current);
    const checked = parseProjectDraft(formRef.current);
    if (!checked.data) {
      setErrors(checked.errors);
      setMessage("Check the highlighted fields. Your changes are still here.");
      setTimeout(() => summaryRef.current?.focus(), 0);
      return false;
    }
    if (JSON.stringify(formRef.current) === savedRef.current) {
      setState("saved");
      setMessage("Draft saved.");
      return true;
    }
    busyRef.current = true;
    setState("saving");
    try {
      // Flush edits made during a request before reporting the draft as saved.
      for (;;) {
        const snapshot = { ...formRef.current, tags: [...formRef.current.tags] };
        const result = await saveProjectDraft(projectId, revisionId, versionRef.current, snapshot);
        if (!result.ok) {
          setErrors(result.errors ?? {});
          setMessage(result.message);
          if (result.errors) setTimeout(() => summaryRef.current?.focus(), 0);
          if (result.conflict) setState("conflict");
          else if (result.errors) setState("unsaved");
          else {
            setState("retrying");
            retryCountRef.current += 1;
            const delay = Math.min(30000, 2000 * 2 ** (retryCountRef.current - 1));
            retryRef.current = setTimeout(() => { void save(); }, delay);
          }
          return false;
        }
        versionRef.current = result.updatedAt;
        savedRef.current = JSON.stringify(snapshot);
        retryCountRef.current = 0;
        if (JSON.stringify(formRef.current) === savedRef.current) {
          sessionStorage.removeItem(storageKey);
          setState("saved");
          setMessage("Draft saved.");
          setErrors({});
          return true;
        }
        sessionStorage.setItem(storageKey, JSON.stringify({ base: versionRef.current, draft: formRef.current }));
      }
    } catch {
      setState("retrying");
      setMessage("Connection interrupted. Your text is still here; saving will retry automatically.");
      retryCountRef.current += 1;
      const delay = Math.min(30000, 2000 * 2 ** (retryCountRef.current - 1));
      retryRef.current = setTimeout(() => { void save(); }, delay);
      return false;
    } finally { busyRef.current = false; }
  }, [projectId, revisionId, state, storageKey]);

  async function goTo(next: EditorStep) {
    if (next === step) return;
    if (mediaBusy) return;
    if (JSON.stringify(formRef.current) !== savedRef.current && !(await save())) return;
    setStep(next);
    setErrors({});
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("step");
    else url.searchParams.set("step", next);
    window.history.replaceState(window.history.state, "", url);
    currentUrlRef.current = url.toString();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const currentIndex = steps.findIndex(item => item.id === step);
  const readiness = submissionErrors(draft, new Set(categories.map(category => category.id)));
  const visibleReadiness = checkedReadiness ?? readiness;
  const issueList = Object.entries(errors) as [DraftField, string][];

  async function checkReadiness() {
    setCheckingReadiness(true);
    try {
      const result = await checkDraftReadiness(projectId, revisionId, formRef.current);
      if (result.ok) { setCheckedReadiness(result.errors); setMessage(""); }
      else setMessage(result.message);
    } catch { setMessage("Could not check requirements while disconnected. Your text is still here."); }
    finally { setCheckingReadiness(false); }
  }

  async function openPreview() {
    if (mediaBusy || state === "conflict") return;
    if (JSON.stringify(formRef.current) !== savedRef.current && !(await save())) return;
    router.push(`/dashboard/projects/${projectId}/preview`);
  }

  function input(field: "title" | "project_year", hint: string) {
    return <div className="editor-field" key={field}>
      <label htmlFor={field}>{labels[field]}</label>
      <input id={field} value={draft[field]} placeholder={hint} onChange={event => setValue(field, event.target.value)}
        inputMode={field === "project_year" ? "numeric" : undefined} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `${field}-error` : undefined} />
      {errors[field] && <p id={`${field}-error`} className="editor-field-error">{errors[field]}</p>}
    </div>;
  }
  function area(field: "summary" | "problem_statement" | "objectives" | "methodology" | "results" | "conclusion" | "references_text", hint: string) {
    return <div className="editor-field" key={field}>
      <label htmlFor={field}>{labels[field]}{field === "references_text" && <span className="editor-optional">Optional</span>}</label>
      <textarea id={field} value={draft[field]} placeholder={hint} rows={field === "summary" ? 5 : 7}
        onChange={event => setValue(field, event.target.value)} aria-invalid={!!errors[field]}
        aria-describedby={errors[field] ? `${field}-error` : undefined} />
      {field === "summary" && <small>{draft.summary.length}/600 characters · At least 50 for submission</small>}
      {errors[field] && <p id={`${field}-error`} className="editor-field-error">{errors[field]}</p>}
    </div>;
  }

  return <div className="editor-page">
    <Link className="editor-back-link" href="/dashboard">← My Projects</Link>
    <header className="editor-heading"><div><h1>Publish Project</h1><p>Document your project so others can learn from it.</p></div><span className="editor-private">Private draft</span></header>
    <nav className="editor-steps" aria-label="Project editor steps">
      {steps.map((item, index) => <button key={item.id} type="button" className={item.id === step ? "editor-step editor-step-current" : "editor-step"}
        aria-current={item.id === step ? "step" : undefined} onClick={() => void goTo(item.id)} disabled={state === "saving"}>
        <span className="sr-only">Step {index + 1}: </span><strong>{item.name}</strong>
      </button>)}
    </nav>
    <div className="editor-status-row"><span role="status">{state === "saved" ? "Draft saved" : state === "saving" ? "Saving draft…" : state === "retrying" ? "Waiting to retry save…" : state === "conflict" ? "Save conflict" : "Unsaved changes"}</span><span>Step {currentIndex + 1} of 4</span></div>
    <section className="editor-panel" aria-labelledby="editor-step-title">
      <h2 id="editor-step-title">{step === "review" ? "Review & Submit" : steps[currentIndex].name}</h2>
      {message && <p className={`editor-message ${state === "saved" ? "" : "editor-message-error"}`} role={state === "saved" ? "status" : "alert"}>{message}</p>}
      {issueList.length > 0 && <div className="editor-error-summary" tabIndex={-1} ref={summaryRef} role="alert">
        <strong>Check these fields</strong><ul>{issueList.map(([field, error]) => <li key={field}><button type="button" onClick={() => { void goTo(fieldStep(field)); setTimeout(() => document.getElementById(field)?.focus(), 0); }}>{labels[field]}: {error}</button></li>)}</ul>
      </div>}
      {step === "overview" && <div className="editor-form">
        {input("title", "Give your project a clear title")}
        <div className="editor-pair">
          <div className="editor-field"><label htmlFor="category_id">Category</label><select id="category_id" value={draft.category_id} onChange={event => setValue("category_id", event.target.value)} aria-invalid={!!errors.category_id} aria-describedby={errors.category_id ? "category_id-error" : undefined}>
            <option value="">Select a category</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>{errors.category_id && <p id="category_id-error" className="editor-field-error">{errors.category_id}</p>}</div>
          {input("project_year", "e.g. 2026")}
        </div>
        {area("summary", "In a few sentences, explain what you built or investigated and what you found.")}
      </div>}
      {step === "research" && <div className="editor-form">
        {researchFields.map(field => area(field, {
          problem_statement: "What question or challenge did your project address?",
          objectives: "What did you aim to find out or achieve?",
          methodology: "Describe the steps, materials, and methods you used.",
          results: "What did you observe or measure?",
          conclusion: "What did you learn from your results?",
        }[field]))}
        {area("references_text", "List sources or credits for information and collaborators.")}
        <div className="editor-field"><label htmlFor="tags">Tags <span className="editor-optional">Optional · up to five</span></label>
          <input id="tags" value={tagsText} placeholder="e.g. solar power, charging" onChange={event => { setTagsText(event.target.value); setValue("tags", event.target.value.split(",").map(tag => tag.trim()).filter(Boolean)); }} aria-invalid={!!errors.tags} aria-describedby={errors.tags ? "tags-error" : "tags-hint"} />
          <small id="tags-hint">Separate tags with commas.</small>{errors.tags && <p id="tags-error" className="editor-field-error">{errors.tags}</p>}</div>
      </div>}
      {/* Media stays mounted (hidden when another step is open) so its list and
          image downloads happen once per editor visit, not on every tab switch. */}
      <div hidden={step !== "media"}><MediaStep revisionId={revisionId} onBusyChange={setMediaBusy} pdfUploadsEnabled={pdfUploadsEnabled} /></div>
      {step === "review" && <div className="editor-upcoming"><h3>Review your saved project</h3><p>Open the private preview to see the public layout, choose your author name, confirm originality, and submit for review. Submission does not publish the project.</p>
        <button type="button" className="editor-secondary editor-check" onClick={() => void checkReadiness()} disabled={checkingReadiness}>{checkingReadiness ? "Checking…" : "Check readiness"}</button>
        {Object.keys(visibleReadiness).length ? <div className="editor-readiness"><strong>Complete before submission</strong><ul>{(Object.entries(visibleReadiness) as [DraftField, string][]).map(([field, error]) => <li key={field}><button type="button" onClick={async () => {
          await goTo(fieldStep(field));
          setErrors({ [field]: error });
          setTimeout(() => document.getElementById(field)?.focus(), 0);
        }}>{labels[field]}: {error}</button></li>)}</ul></div> : <p>Required text fields are complete. Attached media and author preference are checked in the private preview.</p>}
        <button type="button" className="editor-primary editor-check" onClick={() => void openPreview()} disabled={state === "saving" || state === "conflict" || mediaBusy}>Save and Open Preview</button>
      </div>}
      <div className="editor-actions">
        {currentIndex > 0 && <button type="button" className="editor-secondary" onClick={() => void goTo(steps[currentIndex - 1].id)} disabled={state === "saving" || mediaBusy}>Back</button>}
        <button type="button" className="editor-secondary" onClick={() => void save()} disabled={state === "saving" || state === "conflict"}>Save Draft</button>
        {currentIndex < 3 && <button type="button" className="editor-primary" onClick={() => void goTo(steps[currentIndex + 1].id)} disabled={state === "saving" || mediaBusy}>Continue</button>}
      </div>
    </section>
  </div>;
}
