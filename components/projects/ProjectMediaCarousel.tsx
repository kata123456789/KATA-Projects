"use client";

import { useState } from "react";
import { ProjectImage } from "./ProjectImage";

export type CarouselImage = { id: string; url: string; alt: string };

/** Cover first, then gallery images; one image at a time with previous/next controls. */
export function ProjectMediaCarousel({ images, title }: { images: readonly CarouselImage[]; title: string }) {
  const [index, setIndex] = useState(0);
  const current = images[index];
  const many = images.length > 1;
  const go = (step: number) => setIndex(value => (value + step + images.length) % images.length);
  return <div className="project-media-carousel" role={many ? "group" : undefined} aria-roledescription={many ? "carousel" : undefined} aria-label={many ? `Images for ${title}` : undefined}>
    <ProjectImage key={current?.id ?? "none"} src={current?.url} alt={current?.alt ?? `Cover photo for ${title}`} title={title} preload={index === 0} />
    {many && <>
      <button type="button" className="project-media-nav project-media-prev" onClick={() => go(-1)} aria-label="Previous image">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="m12 5-5 5 5 5"/></svg>
      </button>
      <button type="button" className="project-media-nav project-media-next" onClick={() => go(1)} aria-label="Next image">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="m8 5 5 5-5 5"/></svg>
      </button>
      <p className="project-media-count" aria-live="polite">Image {index + 1} of {images.length}</p>
    </>}
  </div>;
}
