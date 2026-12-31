import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HelpSearch } from "@/components/help/HelpSearch";
import { parseMarkdown, type Inline } from "@/lib/editorial/markdown";
import { HELP_CATEGORIES, HELP_LAST_UPDATED, findHelpArticle, findHelpCategory, helpPath, relatedHelpArticles } from "@/lib/help/articles";
import { CONTACT_TOPICS } from "@/lib/validation/contact";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const PUBLIC_ROUTES = ["/discover", "/categories", "/guidelines", "/contact", "/login", "/privacy", "/resources", "/blog", "/opportunities"];

function links(nodes: Inline[]): string[] {
  return nodes.flatMap(node => node.type === "link" ? [node.href, ...links(node.children)]
    : node.type === "strong" || node.type === "em" ? links(node.children) : []);
}

describe("help center articles", () => {
  it("has unique, URL-safe slugs and non-empty copy", () => {
    const categorySlugs = new Set<string>();
    for (const category of HELP_CATEGORIES) {
      expect(category.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(categorySlugs.has(category.slug)).toBe(false);
      categorySlugs.add(category.slug);
      expect(category.articles.length).toBeGreaterThan(0);
      expect(new Set(category.articles.map(article => article.slug)).size).toBe(category.articles.length);
      for (const article of category.articles) {
        expect(article.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(article.title.trim()).not.toBe("");
        expect(article.summary.trim()).not.toBe("");
        expect(article.body).not.toMatch(/<[a-z]/i);
      }
    }
    expect(HELP_LAST_UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("only links to pages that exist", () => {
    for (const category of HELP_CATEGORIES) for (const article of category.articles) {
      for (const block of parseMarkdown(article.body)) {
        const inline = block.type === "list" ? block.items.flat() : block.children;
        for (const href of links(inline)) {
          const [path, query] = href.split("?");
          const [, section, categorySlug, articleSlug] = path.split("/");
          if (section === "help") expect(articleSlug ? findHelpArticle(categorySlug, articleSlug) : findHelpCategory(categorySlug), href).not.toBeNull();
          else expect(PUBLIC_ROUTES, `${article.slug} links to ${href}`).toContain(path);
          if (query) expect(CONTACT_TOPICS as readonly string[], href).toContain(new URLSearchParams(query).get("topic"));
        }
      }
    }
  });

  it("points every related reference at a real, different article", () => {
    for (const category of HELP_CATEGORIES) for (const article of category.articles) {
      for (const ref of article.related ?? []) {
        const [cat, slug] = ref.split("/");
        expect(findHelpArticle(cat, slug), `${article.slug} → ${ref}`).not.toBeNull();
        expect(ref).not.toBe(`${category.slug}/${article.slug}`);
      }
      const related = relatedHelpArticles(category.slug, article.slug);
      expect(related.length).toBeGreaterThan(0);
      expect(related.some(item => item.article === article)).toBe(false);
    }
  });

  it("does not mention cancelled or unapproved features", () => {
    const all = JSON.stringify(HELP_CATEGORIES);
    expect(all).not.toMatch(/google|password reset|ticket|live chat|zim science/i);
  });

  it("builds paths and rejects unknown slugs", () => {
    expect(helpPath("a")).toBe("/help/a");
    expect(helpPath("a", "b")).toBe("/help/a/b");
    expect(findHelpCategory("nope")).toBeNull();
    expect(findHelpArticle(HELP_CATEGORIES[0].slug, "nope")).toBeNull();
  });

  it("renders a labelled search combobox", () => {
    const html = renderToStaticMarkup(<HelpSearch entries={[]} />);
    expect(html).toContain('role="search"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain("Search help articles");
  });
});
