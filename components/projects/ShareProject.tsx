"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** Owner-supplied brand icons. Instagram is omitted: it has no web share-by-link endpoint. */
const targets = [
  { name: "LinkedIn", icon: "/design/social-linkedin.png", href: (url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
  { name: "Reddit", icon: "/design/social-reddit.png", href: (url: string, title: string) => `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}` },
  { name: "X", icon: "/design/social-x.png", href: (url: string, title: string) => `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}` },
  { name: "WhatsApp", icon: "/design/social-whatsapp.png", href: (url: string, title: string) => `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
  { name: "Facebook", icon: "/design/social-facebook.png", href: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
] as const;

export function ShareProject({ title, canonicalUrl }: { title: string; canonicalUrl?: string }) {
  const [message, setMessage] = useState("");
  const url = useSyncExternalStore(noopSubscribe,
    () => canonicalUrl || `${window.location.origin}${window.location.pathname}`,
    () => canonicalUrl ?? "");

  async function copy() {
    setMessage("");
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Project link copied.");
    } catch {
      setMessage("Could not copy the link. Copy the page address from your browser.");
    }
  }

  return <div className="project-detail-share">
    <ul aria-label="Share this project">
      {url && targets.map(target => <li key={target.name}>
        <a href={target.href(url, title)} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${target.name} (opens in a new tab)`} title={`Share on ${target.name}`}>
          <Image src={target.icon} alt="" width={25} height={25} unoptimized />
        </a>
      </li>)}
      <li><button type="button" onClick={() => void copy()} aria-label="Copy project link" title="Copy link">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      </button></li>
    </ul>
    <span role="status" aria-live="polite" className="project-detail-share-status">{message}</span>
  </div>;
}
