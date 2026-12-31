import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";

const ids = (html: string) => [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
const hrefs = (html: string) => [...html.matchAll(/ href="#([^"]+)"/g)].map(match => match[1]);

describe("policy pages", () => {
  it("privacy links to a snapshot table at the end, without a jump list", () => {
    const html = renderToStaticMarkup(<PrivacyPage />);
    expect(html).toContain("<h1>Privacy Policy</h1>");
    expect(html).toContain("Effective as of:");
    expect(html).toContain('href="#privacy-snapshot"');
    expect(html).toContain('<table class="legal-table">');
    expect(html.indexOf('id="privacy-snapshot"')).toBeGreaterThan(html.indexOf('id="privacy-contact"'));
    expect(html).not.toContain("legal-jump");
  });

  it("terms list every section, and the short version, in a jump list", () => {
    const html = renderToStaticMarkup(<TermsPage />);
    expect(html).toContain("<h1>Terms of Use</h1>");
    expect(html).toContain("Jump to...");
    const sectionIds = ids(html).filter(id => id.startsWith("terms-"));
    expect(sectionIds.length).toBeGreaterThan(5);
    expect(hrefs(html).filter(id => id.startsWith("terms-")).sort()).toEqual(sectionIds.sort());
  });

  it("every in-page link points at a heading on the page", () => {
    for (const html of [renderToStaticMarkup(<PrivacyPage />), renderToStaticMarkup(<TermsPage />)]) {
      for (const target of hrefs(html)) expect(ids(html)).toContain(target);
    }
  });
});
