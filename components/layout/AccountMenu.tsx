"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { logOut } from "@/app/actions/auth";
import { AccountSettingsForm } from "@/components/auth/AccountSettingsForm";
import { trapDialogFocus } from "@/components/ui/dialog-focus";
import type { ViewerAccount } from "@/lib/auth/viewer";

/**
 * Header account control: a round avatar that opens a popover card (who you are, your
 * sections, settings, help, log out). It is the only navigation for the student pages,
 * so it marks the page you are on. Settings opens as a modal over the current page; the
 * `/settings` page renders the same panel for direct visits.
 */

const icons = {
  projects: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  saved: <path d="M6.5 3.5h11v17L12 16.5l-5.5 4z" />,
  publish: <><path d="M12 5v14M5 12h14" /></>,
  discover: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5s1.2-6.2 3.6-8.5z" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  opportunities: <><path d="M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.4l-5.1 2.7 1-5.6-4.1-4 5.7-.8z" /></>,
  blog: <><path d="M4.5 5.5A1.5 1.5 0 0 1 6 4h4.5a2 2 0 0 1 1.5.7A2 2 0 0 1 13.5 4H18a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 18 19h-4.5a1.5 1.5 0 0 0-1.5 1.5A1.5 1.5 0 0 0 10.5 19H6a1.5 1.5 0 0 1-1.5-1.5z" /><path d="M12 4.7V20.5" /></>,
  about: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.8v.2" /></>,
  help: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.5M12 16.8v.2" /></>,
  logout: <><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14" /><path d="M10 8l-4 4 4 4M6 12h10" /></>,
} as const;

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="account-icon">{icons[name]}</svg>;
}

function isUnder(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function initial(account: ViewerAccount) {
  return (account.displayName.trim() || account.email || "S").charAt(0).toUpperCase();
}

function Avatar({ account, size }: { account: ViewerAccount; size: "sm" | "lg" }) {
  return <span aria-hidden="true" className={`account-avatar account-avatar-${size}`}>{initial(account)}</span>;
}

function MenuLink({ href, icon, current, className = "", children }: { href: string; icon: keyof typeof icons; current?: boolean; className?: string; children: ReactNode }) {
  return <Link href={href} role="menuitem" aria-current={current ? "page" : undefined} className={`account-menu-item ${className}`}>
    <Icon name={icon} /><span>{children}</span>
    {current && <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="account-menu-check"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
  </Link>;
}

const CLOSE_MS = 160;

function SettingsDialog({ account, close }: { account: ViewerAccount; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const panel = dialog.current;
    const previousOverflow = document.body.style.overflow;
    panel?.showModal();
    document.body.style.overflow = "hidden";
    return () => { panel?.close(); document.body.style.overflow = previousOverflow; };
  }, []);

  // Play the exit before unmounting so the layer settles back into the page.
  function dismiss() {
    if (closing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { close(); return; }
    setClosing(true);
    window.setTimeout(close, CLOSE_MS);
  }

  return <dialog ref={dialog} aria-labelledby={titleId} className="settings-modal" data-closing={closing || undefined} onKeyDown={trapDialogFocus}
    onCancel={event => { event.preventDefault(); dismiss(); }}
    onClick={event => { if (event.target === dialog.current) dismiss(); }}>
    <AccountSettingsForm displayName={account.displayName} email={account.email} idPrefix="settings-modal" titleId={titleId} onClose={dismiss} />
  </dialog>;
}

export function AccountMenu({ account }: { account: ViewerAccount }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const name = account.displayName.trim() || "Student";
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    setOpen(false);
    setSettingsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus();
    const outside = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", outside); };
  }, [open]);

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); return; }
    if (event.key === "Tab") { setOpen(false); return; }
    const items = Array.from(menu.current?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? []);
    const current = items.indexOf(document.activeElement as HTMLElement);
    let next: number;
    if (event.key === "ArrowDown") next = (current + 1) % items.length;
    else if (event.key === "ArrowUp") next = (current - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else return;
    event.preventDefault();
    items[next]?.focus();
  }

  // Warm the workspace pages as soon as the pointer heads for the avatar.
  const warmed = useRef(false);
  function warm() {
    if (warmed.current) return;
    warmed.current = true;
    router.prefetch("/dashboard");
    router.prefetch("/dashboard/saved");
  }

  function openSettings() {
    setOpen(false);
    setSettingsOpen(true);
  }

  return <div className="relative" ref={root}>
    <button ref={trigger} type="button" aria-label={`Account menu for ${name}`} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
      onPointerEnter={warm} onFocus={warm}
      onClick={() => setOpen(value => !value)}
      onKeyDown={event => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); } }}
      className="account-trigger">
      <Avatar account={account} size="sm" />
    </button>
    {open && <div ref={menu} id={id} role="menu" aria-label="Account" onKeyDown={onMenuKeyDown} className="account-menu">
      <div className="account-menu-identity">
        <Avatar account={account} size="lg" />
        <div className="min-w-0">
          <p className="account-menu-name">{name}</p>
          {account.email && <p className="account-menu-email">{account.email}</p>}
        </div>
      </div>
      {/* Phones have no header Publish button; it leads the menu instead. */}
      <div className="account-menu-publish only-mobile" onClick={() => setOpen(false)}>
        <Link href="/dashboard/projects/new" role="menuitem" className="site-publish">Publish a project</Link>
      </div>
      <div className="account-menu-group" onClick={() => setOpen(false)}>
        <MenuLink href="/dashboard" icon="projects" current={pathname === "/dashboard"}>My projects</MenuLink>
        <MenuLink href="/dashboard/saved" icon="saved" current={pathname === "/dashboard/saved"}>Saved projects</MenuLink>
        <MenuLink href="/dashboard/projects/new" icon="publish" current={pathname === "/dashboard/projects/new"} className="only-desktop">Publish a project</MenuLink>
        <MenuLink href="/discover" icon="discover" current={pathname === "/discover"} className="only-mobile">Discover</MenuLink>
        <MenuLink href="/categories" icon="projects" current={pathname === "/categories"} className="only-mobile">All categories</MenuLink>
      </div>
      <div className="account-menu-group" onClick={() => setOpen(false)}>
        {pathname === "/settings"
          ? <MenuLink href="/settings" icon="settings" current>Settings</MenuLink>
          : <button type="button" role="menuitem" onClick={openSettings} className="account-menu-item"><Icon name="settings" /><span>Settings</span></button>}
      </div>
      {/* Everything that sits under "More" for guests lives here for signed-in students. */}
      <div className="account-menu-group" onClick={() => setOpen(false)}>
        <MenuLink href="/opportunities" icon="opportunities" current={isUnder(pathname, "/opportunities")}>Opportunities</MenuLink>
        <MenuLink href="/blog" icon="blog" current={isUnder(pathname, "/blog")}>Blog</MenuLink>
        <MenuLink href="/guidelines" icon="help" current={pathname === "/guidelines"}>Submission guidelines</MenuLink>
        <MenuLink href="/about" icon="about" current={pathname === "/about"}>About</MenuLink>
      </div>
      {/* Not closed on click: unmounting the form would cancel its submission. */}
      <div className="account-menu-group">
        <form action={logOut}><button type="submit" role="menuitem" className="account-menu-item"><Icon name="logout" /><span>Log out</span></button></form>
      </div>
      <div className="account-menu-legal" onClick={() => setOpen(false)}>
        <Link href="/privacy" role="menuitem" aria-current={pathname === "/privacy" ? "page" : undefined}>Privacy</Link>
        <span aria-hidden="true">·</span>
        <Link href="/terms" role="menuitem" aria-current={pathname === "/terms" ? "page" : undefined}>Terms</Link>
      </div>
    </div>}
    {settingsOpen && <SettingsDialog account={account} close={() => { setSettingsOpen(false); trigger.current?.focus(); }} />}
  </div>;
}
