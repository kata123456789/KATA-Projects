import { loadPublicMedia } from "@/lib/media/public-delivery";
import { parsePublicMediaQuery } from "@/lib/media/public-url";
import { mediaTag, projectMediaTag, publicCacheHeaders } from "@/lib/media/cdn";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

// Errors and "not public" answers are never cached: a file that becomes public later
// (on approval) must not be stuck behind a cached 404.
const uncached = (error: string, status: number) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Public project media for anyone, cached by Vercel's CDN. The proxy does not run
 * here (see `proxy.ts`), and nothing reads cookies, so one cached copy is correct
 * for every visitor. Unpublishing or replacing a revision purges the project's tag.
 */
export async function GET(request: Request, { params }: Params) {
  const width = parsePublicMediaQuery(new URL(request.url).searchParams);
  if (width === "invalid") return uncached("Unsupported image size.", 400);
  try {
    const file = await loadPublicMedia((await params).id, width);
    if (!file) return uncached("Media was not found.", 404);
    return new Response(file.body, {
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": `${file.disposition}; filename="${file.filename}"`,
        "Content-Security-Policy": "sandbox",
        "X-Content-Type-Options": "nosniff",
        ...publicCacheHeaders([mediaTag(file.mediaId), projectMediaTag(file.projectId)]),
      },
    });
  } catch {
    return uncached("Media is temporarily unavailable.", 503);
  }
}
