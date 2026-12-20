"use client";

import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * One fade per page change. Keying on the pathname makes a navigation an exit of the old page,
 * which fades out (`.page-exit` in globals.css); the incoming skeleton or page fades in with a
 * CSS animation when it mounts. `default="none"` stops every other update inside <main> (router
 * re-renders while streaming, Suspense reveals, query-string changes such as Discover filters or
 * editor steps) from starting another view transition, which used to replay the crossfade and
 * briefly flash the previous page.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <ViewTransition key={pathname} exit="page-exit" default="none">{children}</ViewTransition>;
}
