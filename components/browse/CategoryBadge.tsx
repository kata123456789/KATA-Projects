type CategoryIcon = "leaf" | "flask" | "atom" | "code" | "gear" | "sprout" | "earth" | "sigma" | "spark";

// Keep category symbols, while the shared badge colors follow the site theme.
const categoryIcons: Record<string, CategoryIcon> = {
  biology: "leaf",
  chemistry: "flask",
  physics: "atom",
  "computer-science": "code",
  engineering: "gear",
  "agricultural-science": "sprout",
  "environmental-science": "earth",
  mathematics: "sigma",
};

function Icon({ name }: { name: CategoryIcon }) {
  const common = { "aria-hidden": true as const, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, className: "project-category-icon" };
  switch (name) {
    case "leaf": return <svg {...common}><path d="M20 4c-8 0-15 3-15 11a5 5 0 0 0 5 5c8 0 11-7 10-16Z"/><path d="M5 20c2-5 6-8 11-11"/></svg>;
    case "flask": return <svg {...common}><path d="M9 3h6M10 3v7L4.7 19a1.4 1.4 0 0 0 1.2 2h12.2a1.4 1.4 0 0 0 1.2-2L14 10V3M8 15h8"/></svg>;
    case "atom": return <svg {...common}><circle cx="12" cy="12" r="1.5" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.5"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(120 12 12)"/></svg>;
    case "code": return <svg {...common}><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/></svg>;
    case "gear": return <svg {...common}><path d="M8 3h8l5 9-5 9H8l-5-9 5-9Z"/><circle cx="12" cy="12" r="3"/></svg>;
    case "sprout": return <svg {...common}><path d="M12 21v-9m0 4c-5 0-8-2-8-7 5 0 8 2 8 7Zm0-4c0-5 3-8 8-8 0 5-3 8-8 8Z"/></svg>;
    case "earth": return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-3 3-4 6-4 9s1 6 4 9m0-18c3 3 4 6 4 9s-1 6-4 9"/></svg>;
    case "sigma": return <svg {...common}><path d="M19 4H6l7 8-7 8h13"/></svg>;
    case "spark": return <svg {...common}><path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z"/></svg>;
  }
}

export function CategoryBadge({ category }: { category: { slug: string; name: string } }) {
  return <span className="project-category-badge">
    <Icon name={categoryIcons[category.slug] ?? "spark"} />
    <span>{category.name}</span>
  </span>;
}
