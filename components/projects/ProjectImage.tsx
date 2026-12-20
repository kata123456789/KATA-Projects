"use client";

import { useState } from "react";
import Image from "next/image";
import { imageDeliveryProps } from "@/lib/media/public-url";

export function ProjectImage({ src, alt, title, preload = false }: { src?: string; alt: string; title: string; preload?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // The photo fades in once decoded instead of popping in after the page has already faded in.
  return <div className="project-detail-cover" data-loaded={loaded || undefined}>
    {src && !failed
      ? <Image src={src} alt={alt} fill sizes="(min-width: 900px) 55vw, 100vw" preload={preload} {...imageDeliveryProps(src)} className="object-cover" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
      : <div className="project-detail-image-fallback" role="img" aria-label={failed ? `Cover photo for ${title} could not be loaded` : `No cover photo for ${title}`}>
        <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="7" y="10" width="50" height="44" rx="3"/><circle cx="23" cy="24" r="5"/><path d="m9 46 14-14 11 10 8-8 13 12"/></svg>
        <span>{failed ? "Image unavailable" : "No cover photo"}</span>
      </div>}
  </div>;
}
