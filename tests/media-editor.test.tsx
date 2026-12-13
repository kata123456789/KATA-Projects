import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/media/server", () => ({
  MediaAccessError: class MediaAccessError extends Error { constructor(message: string, public status: number) { super(message); } },
  listDraftMedia: vi.fn(), updateDraftMedia: vi.fn(),
}));

import { MediaStep, validateChoice } from "@/components/editor/MediaStep";
import { GET, PATCH } from "@/app/api/media/draft/route";
import { listDraftMedia, updateDraftMedia, MediaAccessError } from "@/lib/media/server";

const revisionId = "bbbbbbbb-0000-4000-8000-000000000001";
const imageId = "dddddddd-0000-4000-8000-000000000001";
const media = [{ id: imageId, revision_id: revisionId, media_type: "image", original_filename: "apparatus.jpg",
  mime_type: "image/jpeg", size_bytes: 1024, validation_status: "accepted", alt_text: "Apparatus",
  is_cover: false, sort_order: 0 }];

describe("media step validation and layout", () => {
  it("rejects invalid type, oversize and the six-image limit before transfer", () => {
    expect(validateChoice(new File(["x"], "bad.svg", { type: "image/svg+xml" }), "image", 0, false, false)).toMatch(/JPEG/);
    expect(validateChoice(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.png", { type: "image/png" }), "image", 0, false, false)).toMatch(/5 MB/);
    expect(validateChoice(new File(["x"], "photo.jpg", { type: "image/jpeg" }), "image", 6, false, false)).toMatch(/six images/);
    expect(validateChoice(new File(["x"], "photo.jpg", { type: "image/jpeg" }), "cover", 6, true, false)).toBeNull();
    expect(validateChoice(new File(["x"], "report.pdf", { type: "application/pdf" }), "pdf", 0, false, true)).toMatch(/replace/);
    expect(validateChoice(new File([new Uint8Array(15 * 1024 * 1024 + 1)], "report.pdf", { type: "application/pdf" }), "pdf", 0, false, false)).toMatch(/15 MB/);
  });

  it("renders distinct cover, image, and PDF controls without a mandatory cover", () => {
    const html = renderToStaticMarkup(<MediaStep revisionId={revisionId} onBusyChange={() => {}} pdfUploadsEnabled />);
    expect(html).toContain("Project Cover Image");
    expect(html).toContain("Additional Project Images");
    expect(html).toContain("Project Report (PDF)");
    expect(html).toContain("Choose project report PDF");
    expect(html).toContain("A cover is recommended");
  });

  it("offers no PDF upload while PDF reports are switched off", () => {
    const html = renderToStaticMarkup(<MediaStep revisionId={revisionId} onBusyChange={() => {}} />);
    expect(html).toContain("Project Cover Image");
    expect(html).not.toContain("Project Report (PDF)");
    expect(html).not.toContain("Choose project report PDF");
  });
});

describe("draft media HTTP metadata", () => {
  beforeEach(() => { vi.mocked(listDraftMedia).mockReset(); vi.mocked(updateDraftMedia).mockReset(); });

  it("loads persisted safe records again after a refresh", async () => {
    vi.mocked(listDraftMedia).mockResolvedValue(media as never);
    const response = await GET(new Request(`http://localhost:3000/api/media/draft?revisionId=${revisionId}`));
    expect(response.status).toBe(200);
    expect((await response.json()).media).toEqual(media);
    expect(listDraftMedia).toHaveBeenCalledWith(revisionId);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("denies a foreign or submitted draft through the owner-scoped service", async () => {
    vi.mocked(listDraftMedia).mockRejectedValue(new MediaAccessError("Draft was not found or cannot be edited.", 404));
    const response = await GET(new Request(`http://localhost:3000/api/media/draft?revisionId=${revisionId}`));
    expect(response.status).toBe(404);
    expect(JSON.stringify(await response.json())).not.toContain(imageId);
  });

  it("passes cover, reorder and alt changes to the atomic authorized service", async () => {
    vi.mocked(updateDraftMedia).mockResolvedValue(media as never);
    for (const payload of [
      { action: "cover", mediaId: imageId },
      { action: "order", mediaId: null, order: [imageId] },
      { action: "alt", mediaId: imageId, altText: "Experiment apparatus" },
    ]) {
      const response = await PATCH(new Request("http://localhost:3000/api/media/draft", {
        method: "PATCH", headers: { origin: "http://localhost:3000", "Content-Type": "application/json" },
        body: JSON.stringify({ revisionId, ...payload }),
      }));
      expect(response.status).toBe(200);
    }
    expect(updateDraftMedia).toHaveBeenCalledTimes(3);
    expect(updateDraftMedia).toHaveBeenCalledWith(revisionId, "order", null, undefined, [imageId]);
  });

  it("rejects cross-origin metadata writes and failed updates", async () => {
    const crossOrigin = await PATCH(new Request("http://localhost:3000/api/media/draft", {
      method: "PATCH", headers: { origin: "https://other.example" }, body: JSON.stringify({ revisionId, action: "cover", mediaId: imageId }),
    }));
    expect(crossOrigin.status).toBe(403);
    vi.mocked(updateDraftMedia).mockRejectedValue(new MediaAccessError("Draft media changed.", 409));
    const conflict = await PATCH(new Request("http://localhost:3000/api/media/draft", {
      method: "PATCH", body: JSON.stringify({ revisionId, action: "cover", mediaId: imageId }),
    }));
    expect(conflict.status).toBe(409);
  });
});
