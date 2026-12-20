import Link from "next/link";
import { AdminNav } from "./AdminNav";

type Section = Parameters<typeof AdminNav>[0]["current"];

/**
 * Admin route loading state: the page's real heading, intro, action and section tabs, with grey
 * rows where the list will appear, so the loaded page replaces only the rows.
 */
export function AdminPageLoading({ section, title, intro, action, eyebrow = "Archive administration", wide = false }: {
  section: Section; title: string; intro?: string; eyebrow?: string; wide?: boolean;
  action?: { label: string; href: string } | "placeholder";
}) {
  return <div className={`${wide ? "admin-categories-page" : "admin-reviews-page"} loading-reveal`} aria-busy="true">
    <header className="admin-reviews-heading">
      <div><p className="admin-eyebrow">{eyebrow}</p><h1>{title}</h1>{intro && <p>{intro}</p>}</div>
      {action === "placeholder" ? <div className="ui-skeleton h-10 w-28 rounded-md" aria-hidden="true" />
        : action && <Link className="admin-review-action" href={action.href}>{action.label}</Link>}
    </header>
    <AdminNav current={section} />
    <p className="admin-queue-caption" role="status">Loading…</p>
    <AdminLoadingRows />
  </div>;
}

export function AdminLoadingRows({ count = 3 }: { count?: number }) {
  return <>{Array.from({ length: count }, (_, index) => <div key={index} className="admin-loading-row ui-skeleton" aria-hidden="true" />)}</>;
}

/** Fallback for admin routes without their own loading state (sign-in excluded). */
export function AdminGenericLoading() {
  return <div className="admin-reviews-page loading-reveal" aria-busy="true">
    <p role="status" className="sr-only">Loading administration…</p>
    <p className="admin-eyebrow">Archive administration</p>
    <h1><span className="ui-skeleton inline-block h-[1em] w-72 max-w-full rounded-md align-middle" aria-hidden="true" /></h1>
    <AdminLoadingRows />
  </div>;
}
