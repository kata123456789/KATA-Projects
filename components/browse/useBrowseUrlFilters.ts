"use client";

import { useCallback, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { parsePublicProjectFilters } from "@/lib/data/public-input";
import type { BrowseFilterChange, BrowseFilters } from "./types";

/** Canonical URL adapter. Wrap consumers in Suspense on statically rendered pages. */
export function useBrowseUrlFilters(): [BrowseFilters, BrowseFilterChange, boolean] {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const filters = parsePublicProjectFilters(new URLSearchParams(searchParams.toString()));
  const update = useCallback<BrowseFilterChange>((next) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of ["q", "category", "year", "sort", "page"]) params.delete(key);
    if (next.q) params.set("q", next.q);
    if (next.categories.length) params.set("category", next.categories.join(","));
    if (next.years.length) params.set("year", next.years.join(","));
    if (next.sort !== "latest") params.set("sort", next.sort);
    if (next.page > 1) params.set("page", String(next.page));
    const query = params.toString();
    startTransition(() => router.push(`${pathname}${query ? `?${query}` : ""}`, { scroll: false }));
  }, [pathname, router, searchParams, startTransition]);
  return [filters, update, pending];
}
