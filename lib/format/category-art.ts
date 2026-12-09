/**
 * Owner-supplied category illustrations (Design Screens, 30 Nov 2026), keyed by category slug.
 * Categories without art (Biology, Agricultural Science, Mathematics, admin-added ones)
 * fall back to a neutral letter circle in the UI.
 */
const categoryArt: Readonly<Record<string, string>> = {
  chemistry: "/design/category-chemistry.png",
  engineering: "/design/category-engineering.png",
  "environmental-science": "/design/category-environmental-science.png",
  physics: "/design/category-physics.png",
  "computer-science": "/design/category-computer-science.png",
};

export function categoryArtFor(slug: string): string | null {
  return categoryArt[slug] ?? null;
}
