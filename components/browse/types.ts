import type { PublicProjectFilters } from "@/lib/data/public-input";

export type BrowseFilters = PublicProjectFilters;
export type BrowseCategory = { slug: string; name: string; projectCount?: number };
export type BrowseYear = { year: number; projectCount?: number };
export type BrowseFilterChange = (next: BrowseFilters) => void;

export function editedFilters(current: BrowseFilters, change: Partial<BrowseFilters>): BrowseFilters {
  return { ...current, ...change, page: 1 };
}

export function clearBrowseFilters(current: BrowseFilters, fixedCategory?: string): BrowseFilters {
  return { ...current, q: "", categories: fixedCategory ? [fixedCategory] : [], years: [], sort: "latest", page: 1 };
}
