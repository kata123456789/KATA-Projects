"use client";

import { useLinkStatus } from "next/link";
import { useEffect, useRef } from "react";

/**
 * Place inside a next/link <Link>. While that link's navigation is pending, it sets `data-pending`
 * on the nearest `[data-pending-scope]` ancestor (or on the link itself) so CSS can show progress.
 * Detail routes skip loading.tsx so they keep real 404 status codes; this is their instant feedback.
 */
export function LinkPending() {
  const { pending } = useLinkStatus();
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = marker.current;
    const target = element?.closest<HTMLElement>("[data-pending-scope]") ?? element?.parentElement;
    if (!target) return;
    target.toggleAttribute("data-pending", pending);
    return () => target.removeAttribute("data-pending");
  }, [pending]);
  return <span ref={marker} hidden />;
}
