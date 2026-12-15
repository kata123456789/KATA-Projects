import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Student workspace page frame (My projects, Saved projects). Navigation between these
 * pages lives in the header's avatar menu, so the frame has no sidebar: a title row with
 * the page's main action, an optional row of filter pills, then full-width content that
 * lines up with Discover's grid.
 */
export function StudentAreaShell({ title, description, action, toolbar, children }: {
  title: string;
  description: ReactNode;
  action?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  return <div className="workspace">
    <header className="workspace-header">
      <div className="min-w-0">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="workspace-header-action">{action}</div>}
    </header>
    {toolbar}
    {children}
  </div>;
}

/** Mobbin-style rounded filter pills; each is a link so filters are shareable and work without JavaScript. */
export function WorkspacePills({ label, items }: { label: string; items: { href: string; label: string; count?: number; current: boolean }[] }) {
  return <nav aria-label={label} className="workspace-pills">
    {items.map(item => <Link key={item.href} href={item.href} scroll={false} aria-current={item.current ? "page" : undefined} className="workspace-pill">
      {item.label}{item.count !== undefined && <span className="workspace-pill-count">{item.count}</span>}
    </Link>)}
  </nav>;
}
