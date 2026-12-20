"use client";

import { ViewTransition, type ReactNode } from "react";
import { useSelectedLayoutSegments } from "next/navigation";

/**
 * One fade per page change. Keying on the pathname makes a navigation an exit of the old page,
 * which fades out (`.page-exit` in globals.css); the incoming skeleton or page fades in with a
 * CSS animation when it mounts. `default="none"` stops every other update inside <main> (router
 * re-renders while streaming, Suspense reveals, query-string changes such as Discover filters or
 * editor steps) from starting another view transition, which used to replay the crossfade and
 * briefly flash the previous page.
 *
 * The key is the page actually rendered under the root layout, not the address bar: opening a
 * project popup over Discover or a category grid changes the URL to /projects/[slug] while the
 * grid stays mounted, and keying on the URL would remount (and reset) the grid underneath.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const page = useSelectedLayoutSegments().join("/");
  return <ViewTransition key={page} exit="page-exit" default="none">{children}</ViewTransition>;
}
