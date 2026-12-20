"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { trapDialogFocus } from "@/components/ui/dialog-focus";
import type { Viewer } from "@/lib/auth/viewer";
import { LinkPending } from "@/components/ui/LinkPending";
import { AccountMenu } from "./AccountMenu";

const infoLinks = [
  { href: "/opportunities", label: "Opportunities" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/guidelines", label: "Guidelines" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
] as const;

export type HeaderCategory = { slug: string; name: string };

function Logo() {
  return <Link href="/" aria-label="The Ambition Archive, home" className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm text-foreground">
    <Image src="/logo/black_app_logo.svg" alt="" width={251} height={399} unoptimized loading="eager" className="h-10 w-auto" />
  </Link>;
}

function HeaderSearch({ id }: { id: string }) {
  return <form role="search" action="/discover" className="site-search">
    <label className="sr-only" htmlFor={id}>Search projects and categories</label>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="site-search-icon"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 5 5"/></svg>
    <input id={id} type="search" name="q" maxLength={100} placeholder="Search projects, categories" className="site-search-input" />
    <button type="submit" className="sr-only">Search</button>
  </form>;
}

function CategoryNav({ categories, pathname }: { categories: readonly HeaderCategory[]; pathname: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  // One row that scrolls sideways; the arrows and fades show only where more categories are hidden.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const update = () => {
      const max = element.scrollWidth - element.clientWidth;
      setEdges({ start: element.scrollLeft > 2, end: element.scrollLeft < max - 2 });
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => { element.removeEventListener("scroll", update); observer.disconnect(); };
  }, [categories.length]);

  // Keep the current category in view when its page opens.
  useEffect(() => {
    const current = scroller.current?.querySelector<HTMLElement>("[aria-current='page']");
    current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  if (!categories.length) return null;
  const scrollBy = (direction: 1 | -1) => {
    const element = scroller.current;
    if (!element) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth * 0.7, behavior: smooth ? "smooth" : "auto" });
  };
  return <nav aria-label="Categories" className="site-category-nav" data-fade-start={edges.start || undefined} data-fade-end={edges.end || undefined}>
    {edges.start && <button type="button" className="site-category-scroll site-category-scroll-start" aria-label="Show previous categories" onClick={() => scrollBy(-1)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg></button>}
    <div ref={scroller} className="site-category-scroller">
      <ul>
        {categories.map(category => {
          const href = `/categories/${encodeURIComponent(category.slug)}`;
          const active = pathname === href;
          return <li key={category.slug}><Link href={href} aria-current={active ? "page" : undefined} className="site-category-link">{category.name}<LinkPending /></Link></li>;
        })}
      </ul>
    </div>
    {edges.end && <button type="button" className="site-category-scroll site-category-scroll-end" aria-label="Show more categories" onClick={() => scrollBy(1)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></button>}
  </nav>;
}

function Dropdown({ label, active, children }: { label: string; active?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus();
    function onOutside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onFocus(event: FocusEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onFocus);
    return () => { document.removeEventListener("pointerdown", onOutside); document.removeEventListener("focusin", onFocus); };
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    if (event.key === "Tab") { setOpen(false); return; }
    const items = Array.from(menu.current?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? []);
    const current = items.indexOf(document.activeElement as HTMLElement);
    let next = current;
    if (event.key === "ArrowDown") next = (current + 1) % items.length;
    else if (event.key === "ArrowUp") next = (current - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else return;
    event.preventDefault();
    items[next]?.focus();
  }

  return <div className="relative" ref={root}>
    <button ref={trigger} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} aria-current={active ? "page" : undefined} onClick={() => setOpen(value => !value)} onKeyDown={event => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); }
      if (event.key === "Escape") setOpen(false);
    }} className={`site-nav-link ${active ? "site-nav-link-active" : ""}`}>{label}</button>
    {open && <div ref={menu} id={id} role="menu" aria-label={label} onKeyDown={onKeyDown} onClick={() => setOpen(false)} className="absolute left-0 top-full z-50 mt-1 min-w-48 rounded-md border border-border bg-surface-raised p-1 shadow-sm">
      {children}
    </div>}
  </div>;
}

function MenuLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} role="menuitem" className="flex min-h-11 items-center rounded px-3 text-sm hover:bg-surface-muted focus-visible:bg-surface-muted">{children}</Link>;
}

/** Icon-only header link for signed-in students; the label is its accessible name and tooltip. */
function HeaderIconLink({ href, label, current, children }: { href: string; label: string; current: boolean; children: ReactNode }) {
  return <Link href={href} aria-label={label} title={label} aria-current={current ? "page" : undefined} className="site-icon-link">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
  </Link>;
}

function MobileMenu({ viewer, close }: { viewer: Viewer; close: () => void }) {
  return <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
    <Link className="mobile-nav-link" href="/discover" onClick={close}>Discover</Link>
    <Link className="mobile-nav-link" href="/categories" onClick={close}>All categories</Link>
    <div className="my-2 border-t border-border" />
    {infoLinks.map(link => <Link key={link.href} className="mobile-nav-link" href={link.href} onClick={close}>{link.label}</Link>)}
    <div className="my-2 border-t border-border" />
    {!viewer.signedIn && <Link className="mobile-nav-link" href="/login" onClick={close}>Log in</Link>}
    <Link className="mobile-nav-link font-semibold" href={viewer.signedIn ? "/dashboard/projects/new" : "/login?next=/dashboard/projects/new"} onClick={close}>Publish</Link>
  </nav>;
}

export function SiteHeader({ viewer, categories = [] }: { viewer: Viewer; categories?: readonly HeaderCategory[] }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileId = useId();
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const mobilePanel = useRef<HTMLDialogElement>(null);
  const initialPath = useRef(pathname);
  const moreActive = infoLinks.some(link => link.href === pathname || pathname.startsWith(`${link.href}/`));
  const publishHref = viewer.signedIn ? "/dashboard/projects/new" : "/login?next=/dashboard/projects/new";

  useEffect(() => {
    if (initialPath.current !== pathname) {
      initialPath.current = pathname;
      setMobileOpen(false);
    }
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const opener = mobileTrigger.current;
    const panel = mobilePanel.current;
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeAtDesktop = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener("change", closeAtDesktop);
    panel?.showModal();
    document.body.style.overflow = "hidden";
    panel?.querySelector<HTMLElement>("button")?.focus();
    return () => { desktop.removeEventListener("change", closeAtDesktop); panel?.close(); document.body.style.overflow = previousOverflow; opener?.focus(); };
  }, [mobileOpen]);

  return <header className="site-header">
    <div className="site-header-bar">
      <Logo />
      <div className="site-header-search"><HeaderSearch id="site-search" /></div>
      <div className="site-header-actions">
        {viewer.account
          ? <nav aria-label="Primary" className="hidden items-center gap-1.5 md:flex">
              <HeaderIconLink href="/dashboard/saved" label="Saved projects" current={pathname === "/dashboard/saved"}><path d="M6.5 3.5h11v17L12 16.5l-5.5 4z" /></HeaderIconLink>
              <HeaderIconLink href="/discover" label="Discover projects" current={pathname === "/discover"}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5s1.2-6.2 3.6-8.5z" /></HeaderIconLink>
            </nav>
          : <nav aria-label="Primary" className="hidden items-center gap-2 md:flex">
              <Link href="/discover" aria-current={pathname === "/discover" ? "page" : undefined} className="site-nav-link">Discover</Link>
              <Dropdown label="More" active={moreActive}>{infoLinks.map(link => <MenuLink key={link.href} href={link.href}>{link.label}</MenuLink>)}</Dropdown>
              <Link href="/login" className="site-nav-link">Log in</Link>
            </nav>}
        {/* On phones Publish moves into the avatar menu (students) or the menu panel (guests). */}
        <Link href={publishHref} className="site-publish site-publish-header">Publish</Link>
        {viewer.account && <AccountMenu account={viewer.account} />}
        {!viewer.account && <button ref={mobileTrigger} type="button" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} aria-controls={mobileId} onClick={() => setMobileOpen(open => !open)} className="inline-flex size-11 items-center justify-center rounded-md md:hidden">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={mobileOpen ? "M5 5l14 14M19 5 5 19" : "M4 7h16M4 12h16M4 17h16"} /></svg>
        </button>}
      </div>
    </div>
    <CategoryNav categories={categories} pathname={pathname} />
    {mobileOpen &&
      <dialog ref={mobilePanel} id={mobileId} aria-label="Navigation menu" onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); setMobileOpen(false); }} onClick={event => { if (event.target === mobilePanel.current) setMobileOpen(false); }} className="mobile-menu-dialog fixed inset-x-0 top-0 z-50 m-0 w-full max-w-none max-h-[100dvh] overflow-y-auto border-0 border-b border-border bg-surface-raised p-4 shadow-sm md:hidden">
        <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold">Menu</span><button type="button" aria-label="Close menu" onClick={() => setMobileOpen(false)} className="inline-flex size-11 items-center justify-center rounded-md text-2xl">×</button></div>
        <MobileMenu viewer={viewer} close={() => setMobileOpen(false)} />
      </dialog>}
  </header>;
}
