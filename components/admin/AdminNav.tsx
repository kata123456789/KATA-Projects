import Link from "next/link";

type Section = "reviews" | "reports" | "projects" | "categories" | "opportunities" | "blog";
const items: Array<{ section: Section; href: string; label: string }> = [
  { section: "reviews", href: "/admin/reviews", label: "Review queue" },
  { section: "reports", href: "/admin/reports", label: "Reports" },
  { section: "projects", href: "/admin/projects", label: "Published projects" },
  { section: "categories", href: "/admin/categories", label: "Categories" },
  { section: "opportunities", href: "/admin/opportunities", label: "Opportunities" },
  { section: "blog", href: "/admin/blog", label: "Blog" },
];

export function AdminNav({ current }: { current: Section }) {
  return <nav className="admin-nav" aria-label="Administration">
    {items.map(item => <Link key={item.section} href={item.href} aria-current={current === item.section ? "page" : undefined}>{item.label}</Link>)}
  </nav>;
}
