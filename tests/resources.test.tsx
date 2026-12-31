import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ResourceHub } from "@/components/resources/ResourceHub";
import { parseMarkdown, type Inline } from "@/lib/editorial/markdown";
import { RESOURCE_TOPICS, findResourceGuide, findResourceTopic, resourcePath } from "@/lib/resources/guides";

const PUBLIC_ROUTES = ["/discover", "/guidelines", "/help", "/contact"];

function links(nodes: Inline[]): string[] {
  return nodes.flatMap(node => node.type === "link" ? [node.href, ...links(node.children)]
    : node.type === "strong" || node.type === "em" ? links(node.children) : []);
}

describe("resource hub guides", () => {
  it("has unique, URL-safe slugs and non-empty copy", () => {
    const topicSlugs = new Set<string>();
    for (const topic of RESOURCE_TOPICS) {
      expect(topic.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(topicSlugs.has(topic.slug)).toBe(false);
      topicSlugs.add(topic.slug);
      expect(topic.guides.length).toBeGreaterThan(0);
      const guideSlugs = new Set(topic.guides.map(guide => guide.slug));
      expect(guideSlugs.size).toBe(topic.guides.length);
      for (const guide of topic.guides) {
        expect(guide.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(guide.title.trim()).not.toBe("");
        expect(guide.summary.trim()).not.toBe("");
        expect(guide.body).not.toMatch(/<[a-z]/i);
      }
    }
  });

  it("only links to pages that exist", () => {
    for (const topic of RESOURCE_TOPICS) for (const guide of topic.guides) {
      for (const block of parseMarkdown(guide.body)) {
        const inline = block.type === "list" ? block.items.flat() : block.children;
        for (const href of links(inline)) {
          const [, section, topicSlug, guideSlug] = href.split("/");
          if (section === "resources") expect(guideSlug ? findResourceGuide(topicSlug, guideSlug) : findResourceTopic(topicSlug), href).not.toBeNull();
          else expect(PUBLIC_ROUTES, `${guide.slug} links to ${href}`).toContain(href);
        }
      }
    }
  });

  it("builds paths and rejects unknown slugs", () => {
    expect(resourcePath("a", "b")).toBe("/resources/a/b");
    expect(findResourceTopic("nope")).toBeNull();
    expect(findResourceGuide(RESOURCE_TOPICS[0].slug, "nope")).toBeNull();
  });

  it("renders every topic card with a labelled search box", () => {
    const cards = RESOURCE_TOPICS.map(topic => ({ id: topic.slug, title: topic.title, href: resourcePath(topic.slug),
      links: topic.guides.map(guide => ({ href: resourcePath(topic.slug, guide.slug), label: guide.title })) }));
    const html = renderToStaticMarkup(<ResourceHub cards={cards} />);
    expect(html).toContain('role="search"');
    expect(html).toContain("Search resources");
    for (const topic of RESOURCE_TOPICS) expect(html).toContain(`href="${resourcePath(topic.slug)}"`);
  });
});
