import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CategoryIcon } from "@/components/ui/CategoryIcon";

describe("category icon", () => {
  it("draws placeholder-style art for every active category", () => {
    for (const slug of ["agricultural-science", "animal-sciences", "biomedical-sciences", "chemistry",
      "computer-science", "earth-sciences", "energy", "engineering", "environmental-science", "mathematics",
      "plant-sciences", "physics", "astronomy-space-sciences", "social-sciences"]) {
      const html = renderToStaticMarkup(<CategoryIcon slug={slug} name={slug} />);
      expect(html).toContain("category-art");
      expect(html).toContain("<svg");
      expect(html).toContain("linear-gradient");
    }
  });
  it("falls back to a letter for admin-added categories", () => {
    const html = renderToStaticMarkup(<CategoryIcon slug="astronomy" name="Astronomy" />);
    expect(html).toContain("category-icon-fallback");
    expect(html).toContain(">A<");
  });
});
