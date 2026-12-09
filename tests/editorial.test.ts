import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/admin", () => ({ getAdminAccess: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

import { parseInline, parseMarkdown, plainText, safeHref } from "../lib/editorial/markdown";
import { parseEditorialInput, parseExternalUrl, slugify } from "../lib/validation/editorial";
import { deadlineLabel, eventRange, formatDay } from "../lib/format/editorial-dates";
import { RichText } from "../components/editorial/RichText";
import { getAdminAccess } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { POST as savePost } from "../app/api/admin/editorial/route";
import { DELETE as deletePost } from "../app/api/admin/editorial/[id]/route";
import { GET as getCover } from "../app/api/editorial/[id]/cover/route";

const accessMock = vi.mocked(getAdminAccess);
const publicClientMock = vi.mocked(createSupabaseServerClient);
const postId = "11111111-1111-4111-8111-111111111111";

const validBlog = {
  id: null, kind: "blog_post", slug: "how-to-write-a-research-paper", title: "How to write a research paper",
  summary: "A step-by-step guide.", body: "## Start with a question\n\nWrite it down.", coverAlt: null, byline: "Archive team",
  organizer: null, externalUrl: null, deadline: null, eventStartsOn: null, eventEndsOn: null, isPublished: false,
};

describe("markdown subset", () => {
  it("parses headings, paragraphs, lists, quotes and inline styles", () => {
    const blocks = parseMarkdown("## Plan\n\nFirst line\nsecond line\n\n- one\n- **two**\n\n1. a\n2. b\n\n> tip");
    expect(blocks.map(block => block.type)).toEqual(["heading", "paragraph", "list", "list", "quote"]);
    expect(blocks[1]).toMatchObject({ type: "paragraph", children: [{ type: "text", text: "First line" }, { type: "break" }, { type: "text", text: "second line" }] });
    expect(blocks[2]).toMatchObject({ type: "list", ordered: false });
    expect(blocks[3]).toMatchObject({ type: "list", ordered: true });
  });

  it("allows only https, mailto and site-relative links", () => {
    expect(safeHref("https://example.org/a")).toEqual({ href: "https://example.org/a", external: true });
    expect(safeHref("/guidelines")).toEqual({ href: "/guidelines", external: false });
    expect(safeHref("mailto:team@example.org")?.external).toBe(true);
    for (const bad of ["javascript:alert(1)", "http://example.org", "//evil.example", "data:text/html,x", "https://user:pw@example.org"]) {
      expect(safeHref(bad)).toBeNull();
    }
    expect(parseInline("[click](javascript:alert(1))")).toEqual([{ type: "text", text: "click" }, { type: "text", text: ")" }]);
  });

  it("renders author text as escaped text, never as HTML", () => {
    const html = renderToStaticMarkup(createElement(RichText, { source: "<script>alert(1)</script> and <img src=x onerror=alert(1)>\n\n[safe](https://example.org)" }));
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain('href="https://example.org/"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });

  it("makes plain-text excerpts", () => {
    expect(plainText("## Title\n\n- **Bold** [link](https://x.org)", 50)).toBe("Title Bold link");
  });
});

describe("editorial validation", () => {
  it("accepts a valid blog post and normalises whitespace", () => {
    const parsed = parseEditorialInput({ ...validBlog, title: "  How   to write  " });
    expect(parsed).toMatchObject({ value: { title: "How to write", byline: "Archive team" } });
  });

  it("rejects bad slugs, kinds and blog posts carrying event fields", () => {
    expect(parseEditorialInput({ ...validBlog, slug: "Bad Slug" })).toHaveProperty("error");
    expect(parseEditorialInput({ ...validBlog, kind: "news" })).toHaveProperty("error");
    expect(parseEditorialInput({ ...validBlog, deadline: "2027-01-01" })).toHaveProperty("error");
  });

  it("requires a body before publishing", () => {
    expect(parseEditorialInput({ ...validBlog, body: "short", isPublished: true })).toHaveProperty("error");
  });

  it("validates opportunity dates and official links", () => {
    const base = { ...validBlog, kind: "opportunity", byline: null, slug: "zimbabwe-science-fair" };
    expect(parseEditorialInput({ ...base, deadline: "2027-02-30" })).toHaveProperty("error");
    expect(parseEditorialInput({ ...base, eventStartsOn: "2027-05-10", eventEndsOn: "2027-05-01" })).toHaveProperty("error");
    expect(parseEditorialInput({ ...base, externalUrl: "http://example.org" })).toHaveProperty("error");
    expect(parseEditorialInput({ ...base, externalUrl: "https://example.org/fair", deadline: "2027-03-01" }))
      .toMatchObject({ value: { externalUrl: "https://example.org/fair", deadline: "2027-03-01", byline: null } });
    expect(parseExternalUrl("javascript:alert(1)")).toHaveProperty("error");
  });

  it("slugifies titles", () => {
    expect(slugify("Ways to Research: A Guide!")).toBe("ways-to-research-a-guide");
  });
});

describe("editorial dates", () => {
  it("formats date-only values without timezone drift", () => {
    expect(formatDay("2027-03-01")).toBe("01 Mar, 2027");
    expect(eventRange("2027-05-10", "2027-05-12")).toBe("10 May, 2027 – 12 May, 2027");
    expect(eventRange("2027-05-10", null)).toBe("10 May, 2027");
  });

  it("marks deadlines open or closed in Harare time", () => {
    const now = new Date("2027-03-01T10:00:00Z");
    expect(deadlineLabel("2027-03-01", now)).toEqual({ text: "Apply by 01 Mar, 2027", closed: false });
    expect(deadlineLabel("2027-02-28", now)).toEqual({ text: "Closed 28 Feb, 2027", closed: true });
  });
});

function request(body: unknown, origin = "http://localhost") {
  return new Request("http://localhost/api/admin/editorial", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin, Host: "localhost" }, body: JSON.stringify(body) });
}

describe("admin editorial API", () => {
  beforeEach(() => { accessMock.mockReset(); publicClientMock.mockReset(); });

  it("rejects cross-origin, guest and student requests before writing", async () => {
    expect((await savePost(request(validBlog, "https://evil.example"))).status).toBe(403);
    accessMock.mockResolvedValue({ kind: "guest", client: {} as never });
    expect((await savePost(request(validBlog))).status).toBe(401);
    accessMock.mockResolvedValue({ kind: "forbidden", client: {} as never });
    expect((await savePost(request(validBlog))).status).toBe(403);
    expect((await deletePost(new Request(`http://localhost/api/admin/editorial/${postId}`, { method: "DELETE", headers: { Origin: "http://localhost", Host: "localhost" } }), { params: Promise.resolve({ id: postId }) })).status).toBe(403);
  });

  it("creates a draft through the admin session and maps duplicate slugs to 409", async () => {
    const single = vi.fn(async () => ({ data: { id: postId }, error: null }));
    const insert = vi.fn(() => ({ select: () => ({ single }) }));
    accessMock.mockResolvedValue({ kind: "admin", email: "", client: { from: () => ({ insert }) } as never });
    const response = await savePost(request(validBlog));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, id: postId });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ kind: "blog_post", slug: validBlog.slug, is_published: false }));
    expect(insert.mock.calls[0]).not.toContainEqual(expect.objectContaining({ cover_image_key: expect.anything() }));

    single.mockResolvedValueOnce({ data: null, error: { code: "23505" } } as never);
    expect((await savePost(request(validBlog))).status).toBe(409);
  });

  it("refuses to change a post's kind", async () => {
    const maybeSingle = vi.fn(async () => ({ data: { kind: "opportunity", cover_image_key: null }, error: null }));
    accessMock.mockResolvedValue({ kind: "admin", email: "", client: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }) } as never });
    expect((await savePost(request({ ...validBlog, id: postId }))).status).toBe(404);
  });
});

describe("public cover route", () => {
  beforeEach(() => { accessMock.mockReset(); publicClientMock.mockReset(); });

  function client(post: unknown) {
    return {
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: post, error: null }) }) }) }),
      storage: { from: () => ({ download: async () => ({ data: new Blob([new Uint8Array([1, 2, 3])]), error: null }) }) },
    } as never;
  }

  it("returns 404 when RLS hides the post (draft seen by the public)", async () => {
    accessMock.mockResolvedValue({ kind: "guest", client: {} as never });
    publicClientMock.mockResolvedValue(client(null));
    expect((await getCover(new Request("http://localhost"), { params: Promise.resolve({ id: postId }) })).status).toBe(404);
  });

  it("streams a published cover with a short public cache and no storage key", async () => {
    accessMock.mockResolvedValue({ kind: "guest", client: {} as never });
    publicClientMock.mockResolvedValue(client({ cover_image_key: `posts/${postId}.png`, is_published: true }));
    const response = await getCover(new Request("http://localhost"), { params: Promise.resolve({ id: postId }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
  });

  it("serves drafts only to an admin session, never cached", async () => {
    accessMock.mockResolvedValue({ kind: "admin", email: "", client: client({ cover_image_key: `posts/${postId}.jpg`, is_published: false }) });
    const response = await getCover(new Request("http://localhost"), { params: Promise.resolve({ id: postId }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(publicClientMock).not.toHaveBeenCalled();
  });
});

describe("public list paging", () => {
  beforeEach(() => { publicClientMock.mockReset(); });

  function listClient(result: { data: unknown; error: unknown; count: number | null }) {
    const q: Record<string, unknown> = {};
    for (const name of ["select", "eq", "order"]) q[name] = () => q;
    q.range = async () => result;
    return { from: () => q } as never;
  }

  it("flags a page past the end instead of failing", async () => {
    const { getPublishedEditorial } = await import("../lib/data/editorial");
    publicClientMock.mockResolvedValue(listClient({ data: null, error: { code: "PGRST103" }, count: null }));
    expect(await getPublishedEditorial("blog_post", 2)).toMatchObject({ items: [], outOfRange: true });
    publicClientMock.mockResolvedValue(listClient({ data: [], error: null, count: 0 }));
    expect(await getPublishedEditorial("blog_post", 1)).toMatchObject({ items: [], outOfRange: false, totalPages: 1 });
    publicClientMock.mockResolvedValue(listClient({ data: null, error: { code: "XX000" }, count: null }));
    await expect(getPublishedEditorial("blog_post", 1)).rejects.toThrow("Could not load posts.");
  });
});
