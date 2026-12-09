"use client";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

export function ReviewQueueRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    // A return from review detail can restore an older client-side route snapshot.
    router.refresh();
    const onVisible = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);
  return <button className="admin-refresh" type="button" disabled={pending}
    onClick={() => startTransition(() => router.refresh())}>
    {pending ? "Refreshing…" : "Refresh queue"}
  </button>;
}
