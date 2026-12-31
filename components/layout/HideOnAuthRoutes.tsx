"use client";

import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useState, type ReactNode } from "react";

/** Auth pages are a full-screen split layout with only the logo, so site chrome is hidden there. */
export const AUTH_ROUTES = ["/login", "/signup", "/forgot-password", "/reset-password"] as const;

/** The admin portal has its own shell; the public header and footer never appear there. */
export function hidesSiteChrome(pathname: string) {
  return (AUTH_ROUTES as readonly string[]).includes(pathname) || pathname === "/admin" || pathname.startsWith("/admin/");
}

/**
 * The path the site chrome follows. While the sign-in popup is open over a page (the intercepted
 * /login or /signup in the root `@auth` slot), the address bar shows the auth route but the page
 * behind it, with its header and footer, stays as it was.
 */
function useChromePathname() {
  const pathname = usePathname();
  const overlay = useSelectedLayoutSegment("auth")?.startsWith("(.)") ?? false;
  const [background, setBackground] = useState(pathname);
  if (!overlay && background !== pathname) setBackground(pathname);
  return overlay ? background : pathname;
}

export function HideOnAuthRoutes({ children }: { children: ReactNode }) {
  const pathname = useChromePathname();
  if (hidesSiteChrome(pathname)) return null;
  return children;
}

/**
 * The footer follows mobbin.com: it closes marketing and editorial pages (home, about, contact, policies,
 * the categories directory, blog, opportunities, the Help Center, the Resource Hub) but never the browsing product (Discover, a
 * category's project grid, project pages), the student workspace, auth pages or the admin portal.
 */
const FOOTER_PAGES = ["/", "/about", "/guidelines", "/help", "/contact", "/privacy", "/terms", "/categories", "/blog", "/opportunities", "/resources"] as const;
const FOOTER_SECTIONS = ["/blog/", "/help/", "/opportunities/", "/resources/"] as const;

export function showsSiteFooter(pathname: string) {
  return (FOOTER_PAGES as readonly string[]).includes(pathname) || FOOTER_SECTIONS.some(prefix => pathname.startsWith(prefix));
}

export function ShowOnFooterRoutes({ children }: { children: ReactNode }) {
  const pathname = useChromePathname();
  if (!showsSiteFooter(pathname)) return null;
  return children;
}
