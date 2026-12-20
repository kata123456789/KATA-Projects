import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/supabase/admin-session", () => ({ createAdminSessionClient: vi.fn() }));
vi.mock("@/lib/supabase/config", () => ({ getSupabasePublicConfig: () => ({ url: "http://localhost", publishableKey: "pk" }) }));
vi.mock("@vercel/functions", () => ({ dangerouslyDeleteByTag: vi.fn() }));

import { createClient } from "@supabase/supabase-js";
import { dangerouslyDeleteByTag } from "@vercel/functions";
import {
  imageDeliveryProps, isPublicMediaUrl, parsePublicMediaQuery, publicImageLoader, publicMediaUrl, snapPublicImageWidth,
} from "@/lib/media/public-url";
import { publicCacheHeaders, purgeCdnTags } from "@/lib/media/cdn";
import { loadPublicMedia } from "@/lib/media/public-delivery";
import { GET } from "@/app/api/media/public/[id]/route";
import { config as proxyConfig } from "@/proxy";

const mediaId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const projectId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function single(data: unknown, error: unknown = null) {
  const q = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => ({ data, error })) };
  q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
  return q;
}

/** First createClient call is the anonymous view read; the second is the service client. */
function mockClients(visible: unknown, file: Uint8Array) {
  const anonFrom = vi.fn(() => single(visible));
  const download = vi.fn(async () => ({ data: new Blob([file as BlobPart]), error: null }));
  const serviceFrom = vi.fn(() => single({ storage_key: "owner/project/revision/media.jpg", project_revisions: { project_id: projectId } }));
  vi.mocked(createClient)
    .mockReturnValueOnce({ from: anonFrom } as never)
    .mockReturnValueOnce({ from: serviceFrom, storage: { from: vi.fn(() => ({ download })) } } as never);
  return { anonFrom, serviceFrom, download };
}

const jpeg = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 20, g: 120, b: 80 } } }).jpeg().toBuffer().then(b => new Uint8Array(b));

describe("public media URLs", () => {
  it("accepts only an optional allowed width, so the CDN cache cannot be split", () => {
    expect(parsePublicMediaQuery(new URLSearchParams(""))).toBeNull();
    expect(parsePublicMediaQuery(new URLSearchParams("w=640"))).toBe(640);
    for (const bad of ["w=641", "w=99999", "w=abc", "w=640&w=960", "w=640&x=1", "x=1", "w=0640", "w="]) {
      expect(parsePublicMediaQuery(new URLSearchParams(bad)), bad).toBe("invalid");
    }
  });

  it("snaps next/image widths up to an allowed width and leaves private URLs alone", () => {
    expect(snapPublicImageWidth(16)).toBe(384);
    expect(snapPublicImageWidth(750)).toBe(960);
    expect(snapPublicImageWidth(3840)).toBe(1920);
    expect(publicImageLoader({ src: publicMediaUrl(mediaId), width: 828 })).toBe(`/api/media/public/${mediaId}?w=960`);
    expect(publicImageLoader({ src: `/api/media/${mediaId}`, width: 828 })).toBe(`/api/media/${mediaId}`);
    expect(isPublicMediaUrl(`/api/media/${mediaId}`)).toBe(false);
    expect(imageDeliveryProps(`/api/media/${mediaId}`)).toEqual({ unoptimized: true });
    expect(imageDeliveryProps(publicMediaUrl(mediaId))).toHaveProperty("loader");
  });

  it("keeps the proxy (and its session cookies) off the public media route", () => {
    const matcher = new RegExp(`^${proxyConfig.matcher[0]}$`);
    expect(matcher.test(`/api/media/public/${mediaId}`)).toBe(false);
    expect(matcher.test(`/api/media/${mediaId}`)).toBe(true);
    expect(matcher.test("/discover")).toBe(true);
  });
});

describe("public media loading", () => {
  beforeEach(() => {
    process.env.SUPABASE_SECRET_KEY = "test-only";
    vi.mocked(createClient).mockReset();
  });

  it("never touches storage when the anonymous public view does not list the file", async () => {
    const { serviceFrom, download } = mockClients(null, new Uint8Array());
    expect(await loadPublicMedia(mediaId, null)).toBeNull();
    expect(serviceFrom).not.toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
  });

  it("rejects malformed ids before any query", async () => {
    expect(await loadPublicMedia("not-a-uuid", null)).toBeNull();
    expect(createClient).not.toHaveBeenCalled();
  });

  it("serves the original bytes with their stored type when no width is asked", async () => {
    const original = await jpeg(50, 40);
    mockClients({ id: mediaId, media_type: "image", mime_type: "image/jpeg" }, original);
    const file = await loadPublicMedia(mediaId, null);
    expect(file?.contentType).toBe("image/jpeg");
    expect(file?.body).toEqual(original);
    expect(file?.projectId).toBe(projectId);
  });

  it("scales large images down to WebP at the requested width without enlarging small ones", async () => {
    mockClients({ id: mediaId, media_type: "image", mime_type: "image/jpeg" }, await jpeg(2000, 1000));
    const big = await loadPublicMedia(mediaId, 640);
    const meta = await sharp(Buffer.from(big!.body)).metadata();
    expect([big?.contentType, meta.format, meta.width, meta.height]).toEqual(["image/webp", "webp", 640, 320]);

    mockClients({ id: mediaId, media_type: "image", mime_type: "image/jpeg" }, await jpeg(300, 200));
    const small = await loadPublicMedia(mediaId, 1920);
    expect((await sharp(Buffer.from(small!.body)).metadata()).width).toBe(300);
  });

  it("does not resize PDFs", async () => {
    mockClients({ id: mediaId, media_type: "report_pdf", mime_type: "application/pdf" }, new Uint8Array([37, 80, 68, 70]));
    expect(await loadPublicMedia(mediaId, 640)).toBeNull();
  });
});

describe("public media route", () => {
  const params = { params: Promise.resolve({ id: mediaId }) };
  beforeEach(() => {
    process.env.SUPABASE_SECRET_KEY = "test-only";
    vi.mocked(createClient).mockReset();
  });

  it("lets the CDN cache public files under the media and project tags", async () => {
    mockClients({ id: mediaId, media_type: "image", mime_type: "image/jpeg" }, await jpeg(800, 600));
    const response = await GET(new Request(`http://localhost/api/media/public/${mediaId}?w=384`), params);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=300");
    expect(response.headers.get("Vercel-CDN-Cache-Control")).toBe("max-age=86400");
    expect(response.headers.get("Vercel-Cache-Tag")).toBe(`zsa-media-${mediaId},zsa-project-media-${projectId}`);
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });

  it("never caches a 404, so a file approved later is not stuck behind it", async () => {
    mockClients(null, new Uint8Array());
    const response = await GET(new Request(`http://localhost/api/media/public/${mediaId}`), params);
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Vercel-Cache-Tag")).toBeNull();
  });

  it("rejects unsupported query strings before any lookup", async () => {
    const response = await GET(new Request(`http://localhost/api/media/public/${mediaId}?w=500`), params);
    expect(response.status).toBe(400);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe("CDN purge", () => {
  beforeEach(() => { vi.mocked(dangerouslyDeleteByTag).mockReset(); });

  it("hard-deletes the given tags", async () => {
    vi.mocked(dangerouslyDeleteByTag).mockResolvedValue(undefined);
    expect(await purgeCdnTags(["zsa-project-media-x"])).toBe(true);
    expect(dangerouslyDeleteByTag).toHaveBeenCalledWith(["zsa-project-media-x"]);
  });

  it("retries once, then logs and reports failure without throwing", async () => {
    vi.mocked(dangerouslyDeleteByTag).mockRejectedValue(new Error("429"));
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await purgeCdnTags(["zsa-project-media-x"])).toBe(false);
    expect(dangerouslyDeleteByTag).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("builds headers the CDN can cache while browsers keep files only briefly", () => {
    expect(publicCacheHeaders(["a", "b"])).toEqual({
      "Cache-Control": "public, max-age=300", "Vercel-CDN-Cache-Control": "max-age=86400", "Vercel-Cache-Tag": "a,b",
    });
  });
});
