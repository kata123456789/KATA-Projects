"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Auth pages are a full-screen split layout with only the logo, so site chrome is hidden there. */
export const AUTH_ROUTES = ["/login", "/signup", "/forgot-password", "/reset-password"] as const;

/** The admin portal has its own shell; the public header and footer never appear there. */
export function hidesSiteChrome(pathname: string) {
  return (AUTH_ROUTES as readonly string[]).includes(pathname) || pathname === "/admin" || pathname.startsWith("/admin/");
}

export function HideOnAuthRoutes({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (hidesSiteChrome(pathname)) return null;
  return children;
}

/**
 * The footer follows mobbin.com: it closes marketing and editorial pages (home, about, policies,
 * the categories directory, blog, opportunities) but never the browsing product (Discover, a
 * category's project grid, project pages), the student workspace, auth pages or the admin portal.
 */
const FOOTER_PAGES = ["/", "/about", "/guidelines", "/help","/privacy", "/terms", "/categories", "/blog", "/opportunities"] as const;
const FOOTER_SECTIONS = ["/blog/", "/opportunities/"] as const;

export function showsSiteFooter(pathname: string) {
  return (FOOTER_PAGES as readonly string[]).includes(pathname) || FOOTER_SECTIONS.some(prefix => pathname.startsWith(prefix));
}

export function ShowOnFooterRoutes({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (!showsSiteFooter(pathname)) return null;
  return children;
}
