import Image from "next/image";
import Link from "next/link";
import { FooterWordmark } from "./FooterWordmark";

/** Public site footer: logo, link columns, a legal row, then the giant animated wordmark. */
export function SiteFooter({ signedIn }: { signedIn: boolean }) {
  const publishHref = signedIn ? "/dashboard/projects/new" : "/login?next=/dashboard/projects/new";
  const columns = [
    { heading: "Explore", links: [
      { href: "/discover", label: "Discover projects" },
      { href: "/categories", label: "Categories" },
      { href: "/opportunities", label: "Opportunities" },
      { href: "/blog", label: "Blog" },
    ] },
    { heading: "Contribute", links: [
      { href: publishHref, label: "Publish a project" },
      { href: "/guidelines", label: "Submission guidelines" },
      { href: "/resources", label: "Resource Hub" },
      { href: "/help", label: "Help and FAQ" },
    ] },
    { heading: "Archive", links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact us" },
    ] },
  ];

  return <footer className="site-footer">
    <div className="site-footer-inner">
      <div className="site-footer-brand">
        <Link href="/" className="site-footer-logo" aria-label="The Ambition Archive, home">
          <Image src="/logo/dark_app_logo.svg" alt="" width={251} height={399} unoptimized className="h-11 w-auto" />
        </Link>
        <p>Student science projects from across Zimbabwe, reviewed and preserved for the next generation of researchers.</p>
      </div>
      {columns.map(column => <nav key={column.heading} aria-label={`Footer ${column.heading.toLowerCase()}`} className="site-footer-column">
        <p className="site-footer-heading">{column.heading}</p>
        <ul>{column.links.map(link => <li key={link.label}><Link className="site-footer-link" href={link.href}>{link.label}</Link></li>)}</ul>
      </nav>)}
      <p className="site-footer-copyright">© {new Date().getFullYear()} The Ambition Archive</p>
      <nav aria-label="Footer legal" className="site-footer-legal">
        <Link className="site-footer-link" href="/privacy">Privacy</Link>
        <Link className="site-footer-link" href="/terms">Terms</Link>
      </nav>
    </div>
    <FooterWordmark />
  </footer>;
}
