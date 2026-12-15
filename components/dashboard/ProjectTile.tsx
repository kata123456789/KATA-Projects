import Image from "next/image";
import Link from "next/link";
import { dashboardActions, dashboardStatus, type DashboardProject } from "@/lib/data/dashboard";

function updatedLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-ZW", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Harare",
  }).format(date);
}

/** The chip's dot follows the chip's own label: green when public, amber in review, red when feedback is waiting. */
function chipTone(project: DashboardProject, published: boolean): "published" | "attention" | "review" | "neutral" {
  if (published) return "published";
  if (project.latestStatus === "changes_requested" || project.latestStatus === "rejected") return "attention";
  if (project.latestStatus === "pending_review") return "review";
  return "neutral";
}

export function ProjectTile({ project, eager }: { project: DashboardProject; eager: boolean }) {
  const status = dashboardStatus(project);
  const published = project.publication_state === "published" && !!project.published_revision_id;
  // A never-published project is best described by its draft state alone ("Draft", "In Review").
  const chip = status.publication === "Not published" && status.revision ? status.revision : status.publication;
  const note = chip === status.revision ? null : status.revision;
  const needsAction = project.latestStatus === "changes_requested" || project.latestStatus === "rejected";
  const [primary, ...secondary] = dashboardActions(project);
  const meta = [project.categoryName, project.projectYear?.toString()].filter(Boolean).join(" · ");
  return <article className="workspace-card">
    <Link href={primary.href} className="workspace-card-cover" aria-label={`${primary.label}: ${project.title}`}>
      {project.cover
        ? <Image src={project.cover.url} alt="" fill sizes="(min-width: 1200px) 25vw, (min-width: 640px) 50vw, 100vw" unoptimized loading={eager ? "eager" : "lazy"} className="object-cover" />
        : <span className="workspace-card-fallback" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 5h17l7 7v31H12z"/><path d="M29 5v8h7M18 22h12M18 28h12M18 34h8"/></svg>
            <span>No cover photo yet</span>
          </span>}
      <span className={`workspace-status workspace-status-${chipTone(project, published)}`}>{chip}</span>
      <span className="workspace-card-hover" aria-hidden="true">{primary.label}</span>
    </Link>
    <div className="workspace-card-body">
      <h2 className="workspace-card-title"><Link href={primary.href}>{project.title}</Link></h2>
      <p className="workspace-card-meta">
        {meta && <><span>{meta}</span><span aria-hidden="true">·</span></>}
        <span>Updated {updatedLabel(project.updatedAt)}</span>
      </p>
      {note && <p className={`workspace-card-note${needsAction ? " workspace-card-note-attention" : ""}`}>{note}</p>}
      {secondary.length > 0 && <div className="workspace-card-actions">
        {secondary.map(action => <Link key={action.label} href={action.href}>{action.label}</Link>)}
      </div>}
    </div>
  </article>;
}
