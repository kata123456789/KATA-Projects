"use client";

import { useEffect, useState } from "react";

/** Sticky "On this page" list that marks the section currently being read. */
export function SectionIndex({ sections }: { sections: ReadonlyArray<{ id: string; title: string }> }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const targets = sections.map(section => document.getElementById(section.id)).filter((el): el is HTMLElement => Boolean(el));
    if (!targets.length || typeof IntersectionObserver === "undefined") return;
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.set(entry.target.id, entry.boundingClientRect.top);
        else visible.delete(entry.target.id);
      }
      const first = sections.find(section => visible.has(section.id));
      if (first) setActive(first.id);
    }, { rootMargin: "-15% 0px -60% 0px" });
    targets.forEach(target => observer.observe(target));
    return () => observer.disconnect();
  }, [sections]);

  return <nav className="project-section-index" aria-label="On this page">
    <ol>
      {sections.map(section => <li key={section.id}>
        <a href={`#${section.id}`} aria-current={active === section.id ? "location" : undefined} onClick={() => setActive(section.id)}>{section.title}</a>
      </li>)}
    </ol>
    <p className="project-section-note">Read the project&apos;s research sections and supporting material.</p>
  </nav>;
}
