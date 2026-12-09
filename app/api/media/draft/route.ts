import { listDraftMedia, updateDraftMedia, MediaAccessError } from "@/lib/media/server";
import { isSameOriginRequest } from "@/lib/media/origin";

export const runtime = "nodejs";

async function readSmallJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) throw new MediaAccessError("Request is too large.", 413);
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(new TextDecoder().decode(Buffer.concat(chunks))); }
  catch { throw new MediaAccessError("Invalid JSON.", 400); }
}

export async function GET(request: Request) {
  try {
    const revisionId = new URL(request.url).searchParams.get("revisionId");
    if (!revisionId) return Response.json({ error: "Revision is required." }, { status: 400 });
    return Response.json({ media: await listDraftMedia(revisionId) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof MediaAccessError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Draft media is unavailable." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin changes are not allowed." }, { status: 403 });
    if (Number(request.headers.get("content-length")) > 4096) return Response.json({ error: "Request is too large." }, { status: 413 });
    const body = await readSmallJson(request);
    if (!body || typeof body !== "object") return Response.json({ error: "Invalid request." }, { status: 400 });
    const data = body as Record<string, unknown>;
    if (typeof data.revisionId !== "string" || !["cover", "order", "alt"].includes(String(data.action))
      || (data.mediaId !== null && typeof data.mediaId !== "string")) {
      return Response.json({ error: "Invalid media change." }, { status: 400 });
    }
    const action = data.action as "cover" | "order" | "alt";
    if (action === "alt" && typeof data.altText !== "string") return Response.json({ error: "Description is required." }, { status: 400 });
    if (action === "order" && (!Array.isArray(data.order) || data.order.some(id => typeof id !== "string"))) {
      return Response.json({ error: "Invalid image order." }, { status: 400 });
    }
    const media = await updateDraftMedia(data.revisionId, action, data.mediaId ?? null,
      typeof data.altText === "string" ? data.altText : undefined,
      Array.isArray(data.order) ? data.order as string[] : undefined);
    return Response.json({ media }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof MediaAccessError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Media change is unavailable." }, { status: 500 });
  }
}
