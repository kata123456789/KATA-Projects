import { uploadDraftMedia, MediaAccessError } from "@/lib/media/server";
import { MediaValidationError } from "@/lib/media/validation";
import { isSameOriginRequest } from "@/lib/media/origin";

export const runtime = "nodejs";
const MAX_MULTIPART_BYTES = 16 * 1024 * 1024;

async function boundedFormData(request: Request): Promise<FormData> {
  const reader = request.body?.getReader();
  if (!reader) throw new MediaValidationError("Upload body is required.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_MULTIPART_BYTES) throw new MediaValidationError("Upload exceeds 16 MB.", 413);
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const multipart = new Request("http://localhost/upload", {
    method: "POST",
    headers: { "content-type": request.headers.get("content-type") ?? "" },
    body: Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))),
  });
  return multipart.formData();
}

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return Response.json({ error: "Cross-origin upload is not allowed." }, { status: 403 });
    }
    const contentLength = Number(request.headers.get("content-length"));
    if (contentLength > MAX_MULTIPART_BYTES) return Response.json({ error: "Upload exceeds 16 MB." }, { status: 413 });
    const form = await boundedFormData(request);
    const revisionId = form.get("revisionId");
    const file = form.get("file");
    const replaceMediaId = form.get("replaceMediaId");
    if (typeof revisionId !== "string" || !(file instanceof File)) {
      return Response.json({ error: "Revision and file are required." }, { status: 400 });
    }
    if (replaceMediaId !== null && typeof replaceMediaId !== "string") return Response.json({ error: "Invalid replacement." }, { status: 400 });
    const media = await uploadDraftMedia(revisionId, file, replaceMediaId || undefined);
    return Response.json({ media }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof MediaAccessError || error instanceof MediaValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Upload is unavailable." }, { status: 500 });
  }
}
