"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { trapDialogFocus } from "@/components/ui/dialog-focus";

/**
 * Shows a project over the Discover or category grid (as on Mobbin), so the grid, its loaded
 * pages and scroll position stay exactly where they were. Rendered by the intercepted
 * /projects/[slug] routes, which keep the project URL in the address bar; a reload or shared
 * link opens the full page instead.
 *
 * It lives in a layout, so moving between projects inside it (similar projects) keeps it open.
 * Closing goes back through every project opened in it, to the grid that opened it.
 */
export function ProjectModal({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  // History entries this popup has added; closing steps back over all of them.
  const depth = useRef(1);
  const popped = useRef(false);
  const lastPath = useRef(pathname);
  const closing = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!element.open) element.showModal();
    element.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onPop = () => { popped.current = true; };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if (element.open) element.close();
      document.body.style.overflow = overflow;
      // Back on the grid, return focus to the card that opened the popup.
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    // Compare with the last path seen, so a repeated effect run (React Strict Mode) never
    // counts the same navigation twice.
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    // Back/Forward inside the popup fire popstate; a link adds an entry. Forward is counted as
    // a step back, which can only make closing stop early, never leave the grid behind.
    depth.current = Math.max(1, depth.current + (popped.current ? -1 : 1));
    popped.current = false;
    closing.current = false;
    dialog.current?.scrollTo({ top: 0 });
  }, [pathname]);

  function close() {
    if (closing.current) return;
    closing.current = true;
    window.history.go(-depth.current);
  }

  function onClick(event: MouseEvent<HTMLDialogElement>) {
    // A click on the backdrop lands on the <dialog> itself, outside its content box.
    if (event.target === dialog.current) { close(); return; }
    // Section links scroll inside the popup without adding history entries, so closing
    // still returns straight to the grid.
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    const target = link && document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target || !dialog.current?.contains(target)) return;
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  return <dialog ref={dialog} className="project-modal" aria-labelledby="project-detail-title" tabIndex={-1}
    onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); close(); }} onClick={onClick}>
    <div className="project-modal-content">
      <button type="button" className="project-modal-close" onClick={close} aria-label="Close project">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {children}
    </div>
  </dialog>;
}

/** Shown in the popup while the project loads. */
export function ProjectModalLoading() {
  return <div className="project-detail" aria-busy="true" aria-label="Loading project">
    <div className="project-modal-loading-title ui-skeleton" />
    <div className="project-detail-hero">
      <div className="project-detail-cover ui-skeleton" />
      <div className="project-detail-meta">
        <div className="project-detail-loading-chip ui-skeleton" />
        <div className="project-detail-loading-chip ui-skeleton" />
        <div className="project-detail-loading-chip ui-skeleton" />
        <div className="project-detail-loading-panel ui-skeleton" />
      </div>
    </div>
  </div>;
}

/** An intercepted link to a project that is no longer public. */
export function ProjectModalMissing() {
  return <div className="project-modal-missing">
    <h1 id="project-detail-title">This project is not available</h1>
    <p>It may have been unpublished or replaced. Close this window to keep browsing.</p>
  </div>;
}
