"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Horizontally scrolling row with previous/next buttons. Items stay in normal tab order,
 * so keyboard users reach every card without the buttons; the buttons are a pointer convenience.
 */
export function Carousel({ label, heading, actions, children, className = "" }: {
  label: string;
  heading: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => { el.removeEventListener("scroll", measure); observer.disconnect(); };
  }, [measure]);

  function scroll(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  }

  return <section className={`home-carousel ${className}`} aria-label={label}>
    <div className="home-section-header">
      <div className="home-section-title">{heading}{actions}</div>
      <div className="home-carousel-buttons">
        <button type="button" onClick={() => scroll(-1)} disabled={edges.start} aria-label={`Previous ${label.toLowerCase()}`}>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="m12 5-5 5 5 5"/></svg>
        </button>
        <button type="button" onClick={() => scroll(1)} disabled={edges.end} aria-label={`Next ${label.toLowerCase()}`}>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="m8 5 5 5-5 5"/></svg>
        </button>
      </div>
    </div>
    <ul ref={track} className="home-carousel-track">{children}</ul>
  </section>;
}
