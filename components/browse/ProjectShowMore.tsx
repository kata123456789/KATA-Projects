"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/* How far below the viewport the next page starts loading. Roughly two to three
   rows of cards, so on a normal scroll the new cards are in place before the
   reader reaches the end of the grid. */
const PREFETCH_MARGIN = "0px 0px 1200px 0px";

const noSubscribe = () => () => {};
// Assume support while server rendering so the button does not flash on hydration.
const useObserverSupported = () => useSyncExternalStore(noSubscribe, () => typeof IntersectionObserver !== "undefined", () => true);

/**
 * Loads the next page automatically as the end of the grid approaches
 * (infinite scroll). The button only appears as a fallback: after a failed
 * request (so a retry is a deliberate click, not a loop) or in a browser
 * without IntersectionObserver.
 */
export function ProjectShowMore({ shown, total, hasMore, loading, error, onClick }: {
  shown: number;
  total: number;
  hasMore: boolean;
  loading: boolean;
  error: string;
  onClick: () => void;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const observerSupported = useObserverSupported();
  // The parent passes a new function each render; read the latest through a ref
  // so the observer is only rebuilt when loading state or the card count changes.
  const loadNext = useRef(onClick);
  useEffect(() => { loadNext.current = onClick; });
  const autoLoad = hasMore && !loading && !error;

  useEffect(() => {
    const target = sentinel.current;
    if (!autoLoad || !target || !observerSupported) return;
    // Recreated after every load: if the sentinel is still within the margin
    // (a tall screen, or a fast scroll), the initial callback loads again.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadNext.current();
    }, { rootMargin: PREFETCH_MARGIN });
    observer.observe(target);
    return () => observer.disconnect();
  }, [autoLoad, observerSupported, shown]);

  if (!hasMore && !error) return null;
  const showButton = Boolean(error) || !observerSupported;
  return <div className="project-show-more" ref={sentinel}>
    <p aria-live="polite">{loading ? "Loading more projects…" : `Showing ${shown} of ${total} projects`}</p>
    {loading && <span className="project-show-more-spinner" aria-hidden="true" />}
    {error && <p role="alert" className="project-show-more-error">{error}</p>}
    {showButton && hasMore && <button type="button" onClick={onClick} disabled={loading} aria-busy={loading}>
      {loading ? "Loading projects…" : error ? "Try again" : "Load more projects"}
    </button>}
  </div>;
}
