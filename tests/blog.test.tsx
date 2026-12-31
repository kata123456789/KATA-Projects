import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/components/ui/LinkPending", () => ({ LinkPending: () => null }));
vi.mock("@/components/ui/RevealChildren", () => ({
  RevealChildren: ({ as: Tag = "div", children, className, "aria-label": label }: { as?: "ul" | "div"; children: React.ReactNode; className?: string; "aria-label"?: string }) =>
    <Tag className={className} aria-label={label}>{children}</Tag>,
}));

import { readingMinutes, readingTimeLabel } from "@/lib/format/reading-time";
import { BlogFeed } from "@/components/blog/BlogFeed";
import { BlogArticle } from "@/components/blog/BlogArticle";
import type { EditorialCard, EditorialPost } from "@/lib/data/editorial";

const card: EditorialCard = {
  id: "11111111-1111-4111-8111-111111111111", kind: "blog_post", slug: "demo-choosing-a-question",
  title: "Demo: Choosing a research question", summary: "A short summary that the feed does not show.",
  coverUrl: null, coverAlt: "", byline: null, organizer: null, deadline: null,
  eventStartsOn: null, eventEndsOn: null, publishedAt: "2026-12-17T08:00:00Z", readingMinutes: 4,
};

describe("reading time", () => {
  it("rounds to whole minutes and never shows zero", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("word ".repeat(100))).toBe(1);
    expect(readingMinutes("word ".repeat(920))).toBe(4);
    expect(readingTimeLabel("word ".repeat(460))).toBe("2 min read");
  });

  it("counts link text but not URLs or Markdown markers", () => {
    expect(readingMinutes(`## ${"- [read](https://example.org/a/very/long/path) **this**\n".repeat(230)}`)).toBe(2);
    expect(readingMinutes("> * - # ** __ \\".repeat(500))).toBe(1);
  });
});

describe("blog feed", () => {
  it("shows cover, title, date and reading time, without the summary", () => {
    const html = renderToStaticMarkup(<BlogFeed data={{ items: [card], page: 1, totalPages: 1 }} />);
    expect(html).toContain("<h1");
    expect(html).toContain('href="/blog/demo-choosing-a-question"');
    expect(html).toContain("Demo: Choosing a research question");
    expect(html).toContain("17 Dec, 2026");
    expect(html).toContain("4 min read");
    expect(html).not.toContain(card.summary);
    expect(html).not.toContain("Older posts");
  });

  it("shows an honest empty state and page links", () => {
    expect(renderToStaticMarkup(<BlogFeed data={{ items: [], page: 1, totalPages: 1 }} />)).toContain("No posts yet");
    const html = renderToStaticMarkup(<BlogFeed data={{ items: [card], page: 2, totalPages: 3 }} />);
    expect(html).toContain('href="/blog"');
    expect(html).toContain('href="/blog?page=3"');
    expect(html).toContain("Page 2 of 3");
  });
});

describe("blog article", () => {
  it("puts the date, reading time and byline above the title and renders the body safely", () => {
    const post: EditorialPost = { ...card, byline: "Archive team", body: "Hello **world** <script>alert(1)</script>", externalUrl: null, updatedAt: card.publishedAt! };
    const html = renderToStaticMarkup(<BlogArticle post={post} />);
    expect(html.indexOf("17 Dec, 2026")).toBeLessThan(html.indexOf("<h1"));
    expect(html).toContain("1 min read");
    expect(html).toContain("Archive team");
    expect(html).toContain("<strong>world</strong>");
    expect(html).not.toContain("<script>");
  });
});
