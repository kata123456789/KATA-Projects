"use client";

import { useState } from "react";
import Image from "next/image";
import { imageDeliveryProps } from "@/lib/media/public-url";

export function ProjectGalleryImage({ url, alt, index, title }: { url: string; alt: string; index: number; title: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className="project-detail-gallery-fallback" role="img" aria-label={`Image ${index} for ${title} could not be loaded`}>Image unavailable</div>;
  return <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open image ${index} for ${title} in a new tab`}>
    <Image src={url} alt={alt} width={300} height={200} sizes="(max-width: 640px) 45vw, 180px" {...imageDeliveryProps(url)} onError={() => setFailed(true)} />
    <span>View image {index}</span>
  </a>;
}
