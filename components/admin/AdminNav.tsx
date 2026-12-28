"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin/reviews", label: "Review queue" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/projects", label: "Published projects" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/opportunities", label: "Opportunities" },
  { href: "/admin/blog", label: "Blog" },
];

/**
 * Section tabs. Rendered once by the admin layout so they stay mounted while the page below
 * changes; the active tab follows the URL. Shown only on the section list pages.
 */
export function AdminNav() {
  const pathname = usePathname().replace(/\/$/, "");
  if (!items.some(item => item.href === pathname)) return null;
  return <div className="admin-nav-wrap">
    <nav className="admin-nav" aria-label="Administration">
      {items.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}>{item.label}</Link>)}
    </nav>
  </div>;
}
