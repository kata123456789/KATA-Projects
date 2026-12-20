import "server-only";
import { dangerouslyDeleteByTag } from "@vercel/functions";

/**
 * Vercel CDN cache tags for publicly cached files. Responses carry these in the
 * `Vercel-Cache-Tag` header; purging a tag removes every cached variant (all widths).
 * Tags are scoped to the Vercel project and environment.
 */
export const projectMediaTag = (projectId: string) => `zsa-project-media-${projectId}`;
export const mediaTag = (mediaId: string) => `zsa-media-${mediaId}`;
export const editorialCoverTag = (postId: string) => `zsa-editorial-cover-${postId}`;

/**
 * How long Vercel's CDN keeps a public file. Purges remove files at once; this cap
 * only bounds the damage if a purge call fails.
 */
export const CDN_MAX_AGE_SECONDS = 24 * 60 * 60;
/** How long a visitor's browser (and any shared proxy) may reuse a public file. Purges cannot reach these. */
export const BROWSER_MAX_AGE_SECONDS = 300;

export function publicCacheHeaders(tags: string[]): Record<string, string> {
  return {
    "Cache-Control": `public, max-age=${BROWSER_MAX_AGE_SECONDS}`,
    "Vercel-CDN-Cache-Control": `max-age=${CDN_MAX_AGE_SECONDS}`,
    "Vercel-Cache-Tag": tags.join(","),
  };
}

/**
 * Hard-delete cached entries for these tags (not stale-while-revalidate: content
 * that stopped being public must never be served again, even once).
 * Outside Vercel this is a no-op. Never throws: the database change has already
 * committed, so a failure is logged and the CDN's max-age caps the exposure.
 */
export async function purgeCdnTags(tags: string[]): Promise<boolean> {
  if (!tags.length) return true;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      await dangerouslyDeleteByTag(tags);
      return true;
    } catch (error) {
      if (attempt === 2) {
        console.error("CDN cache purge failed", { tags, error: error instanceof Error ? error.message : String(error) });
      }
    }
  }
  return false;
}
