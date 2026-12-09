import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getActivePublicCategories } from "@/lib/data/public";
import { SiteHeader, type HeaderCategory } from "./SiteHeader";
import { NetworkStatus } from "./NetworkStatus";
import { HideOnAuthRoutes } from "./HideOnAuthRoutes";

async function headerCategories(): Promise<HeaderCategory[]> {
  // The category row is navigation only; a failed lookup must not take down every page.
  try {
    return (await getActivePublicCategories()).map(({ slug, name }) => ({ slug, name }));
  } catch {
    return [];
  }
}

const footerColumns = [
  { heading: "Category", links: [{ href: "/guidelines", label: "Guidelines" }, { href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }] },
  { heading: "Organization", links: [{ href: "/about", label: "About" }, { href: "/discover", label: "Discover projects" }, { href: "/opportunities", label: "Opportunities" }, { href: "/blog", label: "Blog" }] },
] as const;

export async function SiteShell({ children }: { children: ReactNode }) {
  const [viewer, categories] = await Promise.all([getCurrentViewer(), headerCategories()]);
  return (
    <div className="flex min-h-screen flex-col">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <HideOnAuthRoutes><SiteHeader viewer={viewer} categories={categories} /></HideOnAuthRoutes>
      <NetworkStatus />
      <main className="flex-1" id="main-content" tabIndex={-1}>
        {/* Crossfades page content on navigation and when loading skeletons resolve; the header and footer stay put. */}
        <ViewTransition default="page">{children}</ViewTransition>
      </main>
      <HideOnAuthRoutes><footer className="site-footer">
        <div className="site-footer-inner">
          <div className="site-footer-brand">
            <Link href="/" className="site-footer-wordmark">Zim Science Archive</Link>
            <p>Student science projects from across Zimbabwe, reviewed and preserved for the next generation of researchers.</p>
          </div>
          {footerColumns.map(column => <nav key={column.heading} aria-label={`Footer ${column.heading.toLowerCase()}`} className="site-footer-column">
            <p className="site-footer-heading">{column.heading}</p>
            <ul>{column.links.map(link => <li key={link.href}><Link className="site-footer-link" href={link.href}>{link.label}</Link></li>)}</ul>
          </nav>)}
        </div>
        <div className="site-footer-bottom">
          <p>© {new Date().getFullYear()} Zim Science Archive</p>
          <nav aria-label="Footer legal">
            <Link className="site-footer-link" href="/guidelines">Guidelines</Link>
            <Link className="site-footer-link" href="/privacy">Privacy</Link>
            <Link className="site-footer-link" href="/terms">Terms</Link>
          </nav>
        </div>
      </footer></HideOnAuthRoutes>
    </div>
  );
}
