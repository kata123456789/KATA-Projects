import type { ReactNode } from "react";
import Link from "next/link";
import type { PublicProjectDetail } from "@/lib/data/public";
import { ShareProject } from "./ShareProject";
import { ReportProjectAction } from "./ReportProjectAction";
import { ProjectGalleryImage } from "./ProjectGalleryImage";
import { ProjectSaveAction } from "./ProjectSaveAction";
import { ProjectMediaCarousel } from "./ProjectMediaCarousel";
import { SectionIndex } from "./SectionIndex";
import { RevealChildren } from "@/components/ui/RevealChildren";

function ResearchSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section className="project-detail-panel" id={id} aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{title}</h2>
    <div className="project-detail-panel-content">{children}</div>
  </section>;
}

export function ProjectDetail({ project, canonicalUrl, privatePreview = false, saveState, similarSlot }: {
  project: PublicProjectDetail;
  canonicalUrl?: string;
  privatePreview?: boolean;
  saveState?: { signedIn: boolean; saved: boolean; canSave?: boolean };
  /** The similar-projects rail; streamed separately so it never delays the main content. */
  similarSlot?: ReactNode;
}) {
  const byline = project.authorByline?.trim() || "Student researcher";
  const otherImages = project.media.filter(item => item.type === "image" && item.id !== project.cover?.id);
  const report = project.media.find(item => item.type === "report_pdf");
  const carouselImages = [
    ...(project.cover ? [{ id: project.cover.id, url: project.cover.url, alt: project.cover.alt || `Cover photo for ${project.title}` }] : []),
    ...otherImages.map((item, index) => ({ id: item.id, url: item.url, alt: item.alt || `Project image ${index + 1} for ${project.title}` })),
  ];
  const hasReferences = Boolean(project.sections.references?.trim());
  const hasMedia = otherImages.length > 0 || Boolean(report);
  const sections = [
    { id: "overview", title: "Overview" },
    { id: "problem-statement", title: "Problem Statement" },
    { id: "objectives", title: "Objectives" },
    { id: "methodology", title: "Methodology" },
    { id: "results", title: "Results" },
    { id: "conclusion", title: "Conclusion" },
    ...(hasReferences ? [{ id: "references", title: "References" }] : []),
    ...(hasMedia ? [{ id: "project-media", title: "Media and Project Report" }] : []),
  ];
  const showSimilar = !privatePreview && Boolean(similarSlot);

  return <article className="project-detail">
    <h1 className="project-detail-title" id="project-detail-title">{project.title}</h1>

    <div className="project-detail-hero">
      <ProjectMediaCarousel images={carouselImages} title={project.title} />
      <div className="project-detail-meta">
        <dl className="project-detail-facts">
          <div><dt>Category</dt><dd>{privatePreview ? project.category.name : <Link href={`/categories/${encodeURIComponent(project.category.slug)}`}>{project.category.name}</Link>}</dd></div>
          <div><dt>Project year</dt><dd>{project.projectYear}</dd></div>
          <div><dt>Researcher</dt><dd>{byline}</dd></div>
        </dl>
        {project.tags.length > 0 && <ul className="project-detail-tags" aria-label="Project tags">{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}
        {report && <div className="project-detail-chartboard">
          <p className="project-detail-label">Project report</p>
          <a href={report.url} className="project-detail-report-tile">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>
            <span>Download project report (PDF)</span>
          </a>
        </div>}
        {!privatePreview && saveState?.canSave !== false && <ProjectSaveAction projectId={project.id} title={project.title} signedIn={saveState?.signedIn ?? false} initiallySaved={saveState?.saved ?? false} />}
        {!privatePreview && <ShareProject title={project.title} canonicalUrl={canonicalUrl} />}
      </div>
    </div>

    <div className={`project-detail-body${showSimilar ? " project-detail-body-with-similar" : ""}`}>
      <SectionIndex sections={sections} />
      <RevealChildren className="project-detail-main">
        <details className="project-detail-mobile-index">
          <summary>Jump to a section</summary>
          <ol>{sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ol>
        </details>
        <ResearchSection id="overview" title="Overview"><p>{project.summary}</p></ResearchSection>
        <ResearchSection id="problem-statement" title="Problem Statement"><p>{project.sections.problemStatement}</p></ResearchSection>
        <ResearchSection id="objectives" title="Objectives"><p>{project.sections.objectives}</p></ResearchSection>
        <ResearchSection id="methodology" title="Methodology"><p>{project.sections.methodology}</p></ResearchSection>
        <ResearchSection id="results" title="Results"><p>{project.sections.results}</p></ResearchSection>
        <ResearchSection id="conclusion" title="Conclusion"><p>{project.sections.conclusion}</p></ResearchSection>
        {hasReferences && <ResearchSection id="references" title="References"><p>{project.sections.references}</p></ResearchSection>}
        {hasMedia && <ResearchSection id="project-media" title="Media and Project Report">
          {otherImages.length > 0 && <div className="project-detail-gallery">
            {otherImages.map((item, index) => <ProjectGalleryImage key={item.id} url={item.url} alt={item.alt || `Project image ${index + 1} for ${project.title}`} index={index + 1} title={project.title} />)}
          </div>}
          {report && <a className="project-detail-report-link" href={report.url}>Download project report (PDF)</a>}
        </ResearchSection>}
        {!privatePreview && <ReportProjectAction slug={project.slug} />}
      </RevealChildren>
      {showSimilar && similarSlot}
    </div>
  </article>;
}
