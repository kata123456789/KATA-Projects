import { deleteDraftMedia, downloadAuthorizedMedia, MediaAccessError } from "@/lib/media/server";
import { isSameOriginRequest } from "@/lib/media/origin";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { body, media, isPublic } = await downloadAuthorizedMedia((await params).id);
    const disposition = media.media_type === "report_pdf" ? "attachment" : "inline";
    return new Response(body, {
      headers: {
        "Content-Type": media.mime_type,
        "Content-Disposition": `${disposition}; filename="${media.id}.${media.media_type === "report_pdf" ? "pdf" : media.mime_type.split("/")[1]}"`,
        "Content-Security-Policy": "sandbox",
        "X-Content-Type-Options": "nosniff",
        // Approved public media is immutable per id; let the viewer's browser reuse it
        // briefly (never shared caches). Drafts and review files are never cached.
        "Cache-Control": isPublic ? "private, max-age=300" : "private, no-store, max-age=0",
      },
    });
  } catch (error) {
    if (error instanceof MediaAccessError) return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
    return Response.json({ error: "Media is unavailable." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    if (!isSameOriginRequest(request)) {
      return Response.json({ error: "Cross-origin deletion is not allowed." }, { status: 403 });
    }
    await deleteDraftMedia((await params).id);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof MediaAccessError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Media deletion is unavailable." }, { status: 500 });
  }
}
