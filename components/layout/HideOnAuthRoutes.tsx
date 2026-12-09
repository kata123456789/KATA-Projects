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
