"use client";

import { useEffect, useRef, type CSSProperties } from "react";

const WORDMARK = "The Ambition Archive";

/**
 * Giant footer wordmark. Its letters spring up one after another the first time it scrolls into
 * view. It is decorative (the footer logo is the real home link), so it is hidden from assistive
 * technology. If the wordmark is already on screen at hydration, or JavaScript is off, or the
 * visitor prefers reduced motion, the letters simply stay in place.
 */
export function FooterWordmark() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.state = "waiting";
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      element.dataset.state = "play";
      observer.disconnect();
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.state;
    };
  }, []);

  let letterIndex = 0;
  return <div ref={root} className="site-footer-wordmark-stage" aria-hidden="true">
    <div className="site-footer-wordmark-letters">
      {WORDMARK.split(" ").map((word, wordIndex) => <span key={wordIndex} className="site-footer-wordmark-word">
        {Array.from(word).map((letter, index) => <span key={index} className="site-footer-wordmark-letter" style={{ "--letter": letterIndex++ } as CSSProperties}>{letter}</span>)}
      </span>)}
    </div>
  </div>;
}
