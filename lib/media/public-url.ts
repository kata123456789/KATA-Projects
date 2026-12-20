/**
 * URLs for public (approved, currently published) project media.
 *
 * Public media is served from `/api/media/public/[id]`, a cookie-free route whose
 * responses Vercel's CDN may cache. Drafts, review files and owner previews keep
 * using the private `/api/media/[id]` route. Safe for client components.
 */
export const PUBLIC_MEDIA_PREFIX = "/api/media/public/";

/** The only resized widths the route renders, so the CDN holds a bounded set of variants. */
export const PUBLIC_IMAGE_WIDTHS = [384, 640, 960, 1280, 1920] as const;
export type PublicImageWidth = (typeof PUBLIC_IMAGE_WIDTHS)[number];

export function publicMediaUrl(mediaId: string): string {
  return `${PUBLIC_MEDIA_PREFIX}${encodeURIComponent(mediaId)}`;
}

export function isPublicMediaUrl(src: string | undefined | null): src is string {
  return typeof src === "string" && src.startsWith(PUBLIC_MEDIA_PREFIX) && !src.includes("?");
}

/** Smallest allowed width that covers the requested width (the largest if none does). */
export function snapPublicImageWidth(requested: number): PublicImageWidth {
  return PUBLIC_IMAGE_WIDTHS.find((width) => width >= requested) ?? PUBLIC_IMAGE_WIDTHS[PUBLIC_IMAGE_WIDTHS.length - 1];
}

/** `next/image` loader for public media: builds a srcset from the allowed widths. */
export function publicImageLoader({ src, width }: { src: string; width: number }): string {
  return isPublicMediaUrl(src) ? `${src}?w=${snapPublicImageWidth(width)}` : src;
}

/**
 * Props that make `next/image` request resized public variants, or serve any other
 * (private) URL exactly as given.
 */
export function imageDeliveryProps(src: string | undefined): { loader: typeof publicImageLoader } | { unoptimized: true } {
  return isPublicMediaUrl(src) ? { loader: publicImageLoader } : { unoptimized: true };
}

/**
 * Parse the route's query string. Only an optional allowed `w` is accepted, so the
 * CDN cache cannot be split by arbitrary query strings.
 * Returns the width, `null` for the original file, or `"invalid"`.
 */
export function parsePublicMediaQuery(params: URLSearchParams): PublicImageWidth | null | "invalid" {
  const keys = [...params.keys()];
  if (keys.length === 0) return null;
  if (keys.length !== 1 || keys[0] !== "w") return "invalid";
  const raw = params.get("w") ?? "";
  if (!/^[1-9]\d{2,3}$/.test(raw)) return "invalid";
  const width = Number(raw);
  return (PUBLIC_IMAGE_WIDTHS as readonly number[]).includes(width) ? width as PublicImageWidth : "invalid";
}
