import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Student workspace, laid out like a creator studio: a persistent sidebar (who you are,
 * your sections, then settings and help pinned at the bottom) beside a main column whose
 * title row carries the page's primary action. Styling uses the archive's own tokens.
 */
export const studentAreaLinks = [
  { href: "/dashboard", label: "My Projects" },
  { href: "/dashboard/saved", label: "Saved Projects" },
  { href: "/settings", label: "Settings" },
] as const;

export type StudentAreaHref = (typeof studentAreaLinks)[number]["href"];

const icons: Record<StudentAreaHref | "/guidelines", ReactNode> = {
  "/dashboard": <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  "/dashboard/saved": <path d="M6.5 3.5h11v17L12 16.5l-5.5 4z" />,
  "/settings": <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  "/guidelines": <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.5M12 16.8v.2" /></>,
};

function NavIcon({ href }: { href: keyof typeof icons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="studio-nav-icon">{icons[href]}</svg>;
}

export function StudentAreaShell({ current, displayName, title, description, action, children }: {
  current: StudentAreaHref;
  /** The student's own display name; falls back to a neutral label when unset. */
  displayName: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const name = displayName.trim();
  const sections = studentAreaLinks.filter(link => link.href !== "/settings");
  const link = (href: StudentAreaHref | "/guidelines", label: string) =>
    <Link key={href} href={href} className="studio-nav-link" aria-current={href === current ? "page" : undefined}><NavIcon href={href} /><span>{label}</span></Link>;

  return <div className="studio">
    <aside className="studio-sidebar">
      <div className="studio-identity">
        <span className="studio-avatar" aria-hidden="true">{(name || "S").charAt(0).toUpperCase()}</span>
        <div>
          <p className="studio-identity-label">Your account</p>
          <p className="studio-identity-name">{name || "Student"}</p>
        </div>
      </div>
      <nav aria-label="Your account" className="studio-nav">
        <div className="studio-nav-group">{sections.map(item => link(item.href, item.label))}</div>
        <div className="studio-nav-group studio-nav-footer">
          {link("/settings", "Settings")}
          {link("/guidelines", "Submission guidelines")}
        </div>
      </nav>
    </aside>
    <div className="studio-main">
      <header className="studio-header">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {action}
      </header>
      {children}
    </div>
  </div>;
}
