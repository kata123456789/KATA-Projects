"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LoadingSkeleton } from "@/components/ui/States";
import { editorSteps, type EditorStep } from "./ProjectEditor";

/*
 * Route loading states for the student project flow. Each one renders the real page's markup and
 * fixed copy, with grey blocks only where saved data will appear, so the crossfade into the loaded
 * page changes content without moving anything. `loading-reveal` keeps each one invisible for a
 * moment, so a fast load goes straight to the page without a skeleton flash. Interactive parts are `inert`, not disabled, so
 * they are not dimmed and do not change appearance when the page goes live.
 */

const overviewFields = <div className="editor-form">
  <Field label="Title" />
  <div className="editor-pair"><Field label="Category" /><Field label="Completion Year" /></div>
  <Field label="Summary" area={5} hint="0/600 characters · At least 50 for submission" />
</div>;

const researchFields = <div className="editor-form">
  {["Problem Statement", "Objectives", "Methodology", "Results", "Conclusion"].map(label => <Field key={label} label={label} area={7} />)}
  <Field label="References" optional="Optional" area={7} />
  <Field label="Tags" optional="Optional · up to five" hint="Separate tags with commas." />
</div>;

function Field({ label, area, optional, hint }: { label: string; area?: number; optional?: string; hint?: string }) {
  return <div className="editor-field">
    <label>{label}{optional && <span className="editor-optional">{optional}</span>}</label>
    {area ? <textarea rows={area} readOnly tabIndex={-1} /> : <input readOnly tabIndex={-1} />}
    {hint && <small>{hint}</small>}
  </div>;
}

/** /dashboard/projects/[id]/edit: heading, step tabs and the requested step's form. */
export function EditorLoading() {
  const requested = useSearchParams().get("step");
  const step: EditorStep = requested === "research" || requested === "media" || requested === "review" ? requested : "overview";
  const index = editorSteps.findIndex(item => item.id === step);
  return <div className="editor-page loading-reveal" aria-busy="true">
    <Link className="editor-back-link" href="/dashboard">← My Projects</Link>
    <header className="editor-heading"><div><h1>Publish Project</h1><p>Document your project so others can learn from it.</p></div><span className="editor-private">Private draft</span></header>
    <nav className="editor-steps" aria-label="Project editor steps" inert>
      {editorSteps.map(item => <button key={item.id} type="button" className={item.id === step ? "editor-step editor-step-current" : "editor-step"}><strong>{item.name}</strong></button>)}
    </nav>
    <div className="editor-status-row"><span role="status">Loading draft…</span><span>Step {index + 1} of 4</span></div>
    <section className="editor-panel" inert>
      <h2>{step === "review" ? "Review & Submit" : editorSteps[index].name}</h2>
      {step === "overview" && overviewFields}
      {step === "research" && researchFields}
      {(step === "media" || step === "review") && <div className="editor-form"><LoadingSkeleton className="h-40 w-full" style={{ borderRadius: 6 }} /></div>}
      <div className="editor-actions">
        {index > 0 && <button type="button" className="editor-secondary">Back</button>}
        <button type="button" className="editor-secondary">Save Draft</button>
        {index < 3 && <button type="button" className="editor-primary">Continue</button>}
      </div>
    </section>
  </div>;
}

/** /dashboard/projects/[id]: status pill, title, the two status panels and next steps. */
export function ProjectStatusLoading() {
  return <div className="editor-start project-status loading-reveal" aria-busy="true">
    <p role="status" className="sr-only">Loading project status…</p>
    <Link className="editor-back-link" href="/dashboard">← My Projects</Link>
    <span className="editor-private">Private project status</span>
    <h1><LoadingSkeleton className="inline-block h-[1em] w-3/5 align-middle" /></h1>
    <div className="project-status-overview" aria-hidden="true">
      {["Public version", "Latest version"].map(heading => <section key={heading} className="project-status-panel">
        <h2>{heading}</h2>
        <LoadingSkeleton className="h-7 w-1/2" />
        <LoadingSkeleton className="h-4 w-full" />
      </section>)}
    </div>
    <section className="project-status-next" aria-hidden="true">
      <h2>Next steps</h2>
      <div className="project-status-actions"><LoadingSkeleton className="h-[52px] w-44" style={{ borderRadius: 4 }} /><LoadingSkeleton className="h-[52px] w-40" style={{ borderRadius: 4 }} /></div>
    </section>
  </div>;
}

/** /dashboard/projects/[id]/preview: the private-preview banner above the public project layout. */
export function PreviewLoading() {
  return <div className="loading-reveal" aria-busy="true">
    <p role="status" className="sr-only">Loading preview…</p>
    <div className="preview-banner" aria-hidden="true">
      <div className="w-full"><LoadingSkeleton className="h-5 w-72 max-w-full" /><LoadingSkeleton className="mt-2 h-4 w-[28rem] max-w-full" /></div>
      <div className="preview-banner-actions"><LoadingSkeleton className="h-10 w-28" /><LoadingSkeleton className="h-10 w-32" /></div>
    </div>
    <ProjectDetailSkeleton />
  </div>;
}

/** The public project layout (components/projects/ProjectDetail.tsx): centred title, cover beside the facts. */
export function ProjectDetailSkeleton() {
  return <article className="project-detail" aria-hidden="true">
    <LoadingSkeleton className="mx-auto h-8 w-3/5 max-w-[900px]" />
    <div className="project-detail-hero">
      <LoadingSkeleton className="aspect-[1.45/1] w-full" style={{ borderRadius: 0 }} />
      <div className="project-detail-meta">
        <div className="project-detail-facts">
          {["w-2/5", "w-1/3", "w-1/2", "w-1/4"].map(width => <div key={width}><LoadingSkeleton className="h-4 w-20" /><LoadingSkeleton className={`mt-2 h-5 ${width}`} /></div>)}
        </div>
      </div>
    </div>
  </article>;
}
