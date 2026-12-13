import { afterEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/media/pdf-rebuild", () => ({ rebuildPdf: vi.fn(async () => Buffer.from("%PDF-1.4 rebuilt\n%%EOF\n")) }));
import { canMutateDraftMedia, canReadMedia, mediaObjectKey, type MediaActor, type MediaContext } from "@/lib/media/policy";
import { MediaValidationError, validateMediaFile } from "@/lib/media/validation";
import { isSameOriginRequest } from "@/lib/media/origin";
import { rebuildPdf } from "@/lib/media/pdf-rebuild";

const owner: MediaActor = { id: "11111111-1111-4111-8111-111111111111", role: "student", accountStatus: "active" };
const other: MediaActor = { id: "22222222-2222-4222-8222-222222222222", role: "student", accountStatus: "active" };
const admin: MediaActor = { id: "33333333-3333-4333-8333-333333333333", role: "admin", accountStatus: "active" };
const draft: MediaContext = {
  ownerId: owner.id, projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  revisionId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", revisionStatus: "draft",
  publicationState: "not_published", publishedRevisionId: null, validationStatus: "accepted",
};

describe("private media authorization", () => {
  it("allows only the active owning student to mutate a draft", () => {
    expect(canMutateDraftMedia(owner, draft)).toBe(true);
    expect(canMutateDraftMedia(other, draft)).toBe(false);
    expect(canMutateDraftMedia(admin, draft)).toBe(false);
    expect(canMutateDraftMedia(null, draft)).toBe(false);
    expect(canMutateDraftMedia(owner, { ...draft, revisionStatus: "pending_review" })).toBe(false);
  });

  it("denies other students' drafts and all guests' pending files", () => {
    expect(canReadMedia(other, draft)).toBe(false);
    expect(canReadMedia(null, draft)).toBe(false);
    const pending = { ...draft, revisionStatus: "pending_review" as const };
    expect(canReadMedia(null, pending)).toBe(false);
    expect(canReadMedia(admin, draft)).toBe(false);
    expect(canReadMedia(admin, pending)).toBe(true);
  });

  it("allows guests only the accepted approved current publication", () => {
    const published: MediaContext = {
      ...draft, revisionStatus: "approved", publicationState: "published",
      publishedRevisionId: draft.revisionId,
    };
    expect(canReadMedia(null, published)).toBe(true);
    expect(canReadMedia(null, { ...published, validationStatus: "pending" })).toBe(false);
    expect(canReadMedia(null, { ...published, validationStatus: "blocked" })).toBe(false);
    expect(canReadMedia(null, { ...published, publishedRevisionId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" })).toBe(false);
    expect(canReadMedia(null, { ...published, publicationState: "unpublished" })).toBe(false);
  });

  it("builds only canonical UUID-prefixed keys", () => {
    expect(mediaObjectKey(owner.id, draft.projectId, draft.revisionId, "dddddddd-dddd-4ddd-8ddd-dddddddddddd", "webp"))
      .toBe(`${owner.id}/${draft.projectId}/${draft.revisionId}/dddddddd-dddd-4ddd-8ddd-dddddddddddd.webp`);
    expect(() => mediaObjectKey("../other", draft.projectId, draft.revisionId, owner.id, "pdf")).toThrow();
  });
});

describe("server file verification", () => {
  it("checks the browser origin against the request host", () => {
    const request = (origin: string) => new Request("http://localhost:3100/api/media/upload", {
      headers: { host: "127.0.0.1:3100", origin },
    });
    expect(isSameOriginRequest(request("http://127.0.0.1:3100"))).toBe(true);
    expect(isSameOriginRequest(request("https://other.example"))).toBe(false);
  });

  it("rejects SVG, executable content, and forged image MIME", async () => {
    const svg = new File(["<svg></svg>"], "drawing.svg", { type: "image/svg+xml" });
    const exe = new File(["MZ"], "program.exe", { type: "application/octet-stream" });
    const forged = new File(["<html>bad</html>"], "photo.jpg", { type: "image/jpeg" });
    await expect(validateMediaFile(svg)).rejects.toBeInstanceOf(MediaValidationError);
    await expect(validateMediaFile(exe)).rejects.toBeInstanceOf(MediaValidationError);
    await expect(validateMediaFile(forged)).rejects.toBeInstanceOf(MediaValidationError);
  });

  it("normalizes image bytes and strips metadata", async () => {
    const original = await sharp({ create: { width: 2, height: 2, channels: 3, background: "red" } })
      .withMetadata({ orientation: 1 }).jpeg().toBuffer();
    const checked = await validateMediaFile(new File([new Uint8Array(original)], "photo.JPG", { type: "image/jpeg" }));
    expect(checked.mediaType).toBe("image");
    expect(checked.extension).toBe("jpg");
    expect(checked.validationStatus).toBe("accepted");
    expect((await sharp(checked.bytes).metadata()).exif).toBeUndefined();
  });

  describe("PDF reports", () => {
    const safe = () => new File(["%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF"], "report.pdf", { type: "application/pdf" });
    afterEach(() => { vi.unstubAllEnvs(); vi.mocked(rebuildPdf).mockClear(); });

    it("rejects PDFs while uploads are switched off (the launch default)", async () => {
      vi.stubEnv("PDF_UPLOADS_ENABLED", "");
      await expect(validateMediaFile(safe())).rejects.toThrow(/not being accepted/);
      expect(rebuildPdf).not.toHaveBeenCalled();
    });

    it("never runs PDF processing where only images are allowed", async () => {
      vi.stubEnv("PDF_UPLOADS_ENABLED", "true");
      await expect(validateMediaFile(safe(), { allowPdf: false })).rejects.toThrow(/images are allowed/);
      expect(rebuildPdf).not.toHaveBeenCalled();
    });

    it("stores only the rebuilt bytes and marks them accepted", async () => {
      vi.stubEnv("PDF_UPLOADS_ENABLED", "true");
      const checked = await validateMediaFile(safe());
      expect(rebuildPdf).toHaveBeenCalledTimes(1);
      expect(checked.validationStatus).toBe("accepted");
      expect(checked.bytes.toString("latin1")).toContain("rebuilt");
    });

    it("rejects active content before spending sandbox time", async () => {
      vi.stubEnv("PDF_UPLOADS_ENABLED", "true");
      const active = new File(["%PDF-1.7\n/OpenAction 1 0 R\n%%EOF"], "report.pdf", { type: "application/pdf" });
      await expect(validateMediaFile(active)).rejects.toBeInstanceOf(MediaValidationError);
      expect(rebuildPdf).not.toHaveBeenCalled();
    });
  });
});
