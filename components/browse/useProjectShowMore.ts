"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PublicProjectPage } from "@/lib/data/public";
import { parsePublicProjectFilters, type PublicProjectFilters } from "@/lib/data/public-input";

export function useProjectShowMore(initial: PublicProjectPage, filters: PublicProjectFilters, onSavedIds: (ids: readonly string[]) => void) {
  const searchParams = useSearchParams();
  const visiblePage = parsePublicProjectFilters(new URLSearchParams(searchParams.toString())).page;
  const [pages, setPages] = useState(() => new Map([[initial.page, initial.items]]));
  const [total, setTotal] = useState(initial.total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => activeRequest.current?.abort(), []);
  const page = Math.max(initial.page, visiblePage);
  const seen = new Set<string>();
  const items = [...pages.entries()]
    .filter(([number]) => number <= page)
    .sort(([a], [b]) => a - b)
    .flatMap(([, projects]) => projects)
    .filter(project => {
      if (seen.has(project.id)) return false;
      seen.add(project.id);
      return true;
    });
  const hasMore = page * initial.pageSize < total;

  async function showMore() {
    if (activeRequest.current || !hasMore) return;
    const nextPage = page + 1;
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set("q", filters.q);
      if (filters.categories.length) params.set("category", filters.categories.join(","));
      if (filters.years.length) params.set("year", filters.years.join(","));
      if (filters.sort !== "latest") params.set("sort", filters.sort);
      params.set("page", String(nextPage));
      const response = await fetch(`/api/projects?${params}`, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("Could not load more projects. Please try again.");
      const result = await response.json() as PublicProjectPage & { savedIds: string[] };
      if (result.page !== nextPage || !Array.isArray(result.items) || !Array.isArray(result.savedIds)) {
        throw new Error("Could not load more projects. Please try again.");
      }
      if (controller.signal.aborted) return;
      setPages(current => new Map(current).set(nextPage, result.items));
      setTotal(result.total);
      const visibleIds = new Set(items.map(project => project.id));
      onSavedIds(result.savedIds.filter(id => !visibleIds.has(id)));
      const url = new URL(window.location.href);
      url.searchParams.set("page", String(nextPage));
      window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load more projects. Please try again.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
      if (activeRequest.current === controller) activeRequest.current = null;
    }
  }

  return { items, page, total, hasMore, loading, error, showMore };
}
