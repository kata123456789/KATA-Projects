"use client";

import { useEffect, useRef, type AriaRole, type ReactNode } from "react";

type Tag = "div" | "section" | "ul" | "ol" | "article";

/**
 * Wrapper whose direct children blur and rise into view the first time they scroll on screen.
 *
 * - Children already visible on hydration keep showing; they are never hidden. Only children
 *   still below the fold are hidden, and they come back as they scroll in.
 * - Children added later (for example "Show more" results) follow the same rule.
 * - With `stagger`, children that enter together (one grid row) follow each other by 60 ms.
 * - Without JavaScript, under prefers-reduced-motion, or when printing, nothing is hidden.
 */
export function RevealChildren({ children, className, as: Wrapper = "div", stagger = false, role, "aria-label": ariaLabel }: {
  children: ReactNode; className?: string; as?: Tag; stagger?: boolean; role?: AriaRole; "aria-label"?: string;
}) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const container = root.current;
    if (!container || typeof IntersectionObserver === "undefined" || typeof MutationObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tracked = new Set<HTMLElement>();
    const observer = new IntersectionObserver(entries => {
      const entering = entries.filter(entry => entry.isIntersecting).map(entry => entry.target as HTMLElement);
      entering.forEach((element, order) => {
        if (stagger && entering.length > 1) element.style.setProperty("--reveal-order", String(order));
        element.dataset.reveal = "in";
        observer.unobserve(element);
      });
    }, { rootMargin: "0px 0px -12% 0px" });

    const hideIfBelowFold = (child: Element) => {
      if (!(child instanceof HTMLElement) || child.dataset.reveal) return;
      if (child.getBoundingClientRect().top <= window.innerHeight) return;
      child.dataset.reveal = "pending";
      tracked.add(child);
      observer.observe(child);
    };

    Array.from(container.children).forEach(hideIfBelowFold);
    const mutations = new MutationObserver(records => {
      for (const record of records) record.addedNodes.forEach(node => { if (node instanceof Element) hideIfBelowFold(node); });
    });
    mutations.observe(container, { childList: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      for (const element of tracked) {
        delete element.dataset.reveal;
        element.style.removeProperty("--reveal-order");
      }
    };
  }, [stagger]);

  return <Wrapper ref={root as never} className={className} role={role} aria-label={ariaLabel}>{children}</Wrapper>;
}
