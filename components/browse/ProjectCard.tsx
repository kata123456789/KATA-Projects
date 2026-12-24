"use client";

import { useState, useSyncExternalStore } from "react";
import { isRecentlyPublished } from "@/lib/format/recent";
import Image from "next/image";
import { imageDeliveryProps } from "@/lib/media/public-url";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PublicProjectCard as Project } from "@/lib/data/public";
import { useToast } from "@/components/ui/ToastProvider";
import { loginReturnHref } from "@/lib/auth/return-path";
import { relativeTimeFrom } from "@/lib/format/relative-time";
import { LinkPending } from "@/components/ui/LinkPending";

export type CardSave =
  | { kind: "guest" }
  | { kind: "student"; saved: boolean; onToggleSave: (project: Project, nextSaved: boolean) => Promise<void> | void };

export interface ProjectCardProps { project: Project; save: CardSave; eagerImage?: boolean; showCategory?: boolean }

function CoverFallback({ title, failed }: { title: string; failed: boolean }) {
  return <div className="project-cover-fallback" role="img" aria-label={failed ? `Cover photo for ${title} could not be loaded` : `No cover photo for ${title}`}>
    <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-10"><path d="M12 5h17l7 7v31H12z"/><path d="M29 5v8h7M18 22h12M18 28h12M18 34h8"/></svg>
    <span>{failed ? "Image unavailable" : "No cover photo"}</span>
  </div>;
}

const noSubscription = () => () => {};

/** "New" depends on the visitor's clock, so it renders only after hydration (false on the server). */
function useIsNew(publishedAt: string) {
  return useSyncExternalStore(noSubscription, () => isRecentlyPublished(publishedAt, Date.now()), () => false);
}

export function ProjectCard({ project, save, eagerImage = false, showCategory = false }: ProjectCardProps) {
  const isNew = useIsNew(project.publishedAt);
  const [imageFailed, setImageFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const { announce } = useToast();
  const router = useRouter();
  const href = `/projects/${encodeURIComponent(project.slug)}`;
  const saved = save.kind === "student" && save.saved;
  const published = relativeTimeFrom(project.publishedAt);

  async function toggleSave() {
    if (save.kind === "guest") {
      announce("Log in to save projects.");
      const returnTo = `${window.location.pathname}${window.location.search}`;
      router.push(loginReturnHref(returnTo));
      return;
    }
    if (pending) return;
    setPending(true);
    // The grid's saved-state owner flips the icon optimistically; confirm right away too.
    announce(save.saved ? "Removed from saved projects" : "Saved to your projects");
    try {
      await save.onToggleSave(project, !save.saved);
    } catch {
      announce("Could not update saved projects. Please try again.", "error");
    } finally {
      setPending(false);
    }
  }

  return <article className="project-card" data-pending-scope>
    <Link href={href} className="project-card-cover" tabIndex={-1} aria-hidden="true">
      {project.cover && !imageFailed
        ? <Image src={project.cover.url} alt={project.cover.alt || `Cover photo for ${project.title}`} fill sizes="(min-width: 1200px) 25vw, (min-width: 640px) 50vw, 100vw" {...imageDeliveryProps(project.cover.url)} loading={eagerImage ? "eager" : "lazy"} className="object-cover" onError={() => setImageFailed(true)} />
        : <CoverFallback title={project.title} failed={imageFailed} />}
      {isNew && <span className="project-card-new">New</span>}
      <LinkPending />
    </Link>
    <div className="project-card-body">
      <div className="project-card-heading">
        <h2 className="project-card-title"><Link href={href}>{project.title}<LinkPending /></Link></h2>
        <button type="button" className="project-bookmark" aria-label={saved ? `Remove ${project.title} from saved projects` : `Save ${project.title} to saved projects`} title={saved ? "Remove from saved projects" : "Save project"} aria-pressed={saved} onClick={toggleSave}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M6 3.5h12v17l-6-4-6 4z"/></svg>
        </button>
      </div>
      <p className="project-card-byline">By {project.authorByline?.trim() || "Student researcher"}</p>
      <p className="project-card-meta">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="project-card-clock"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
        {isNew && <span className="sr-only">New project, </span>}
        <time dateTime={project.publishedAt} suppressHydrationWarning>{published || String(project.projectYear)}</time>
        {showCategory && <><span aria-hidden="true">•</span><span>{project.category.name}</span></>}
      </p>
    </div>
  </article>;
}
