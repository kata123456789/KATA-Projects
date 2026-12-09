export const PUBLIC_PAGE_SIZE = 12;

export type PublicSort = "latest" | "oldest" | "title-asc";
export type PublicProjectFilters = {
  q: string;
  categories: string[];
  years: number[];
  sort: PublicSort;
  page: number;
};

type ParamSource = URLSearchParams | Record<string, unknown>;

function values(source: ParamSource, key: string): string[] {
  if (source instanceof URLSearchParams) return source.getAll(key);
  const value = source[key];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  return typeof value === "string" ? [value] : [];
}

function list(source: ParamSource, key: string): string[] {
  return [...new Set(values(source, key).flatMap((value) => value.split(","))
    .map((value) => value.trim().toLowerCase()).filter(Boolean))].slice(0, 20);
}

export function parsePublicProjectFilters(source: ParamSource): PublicProjectFilters {
  const q = (values(source, "q")[0] ?? "").trim().replace(/\s+/g, " ").slice(0, 100);
  const categories = list(source, "category")
    .filter((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 100);
  const years = list(source, "year").filter((value) => /^\d{4}$/.test(value))
    .map(Number).filter((year) => year >= 2000 && year <= new Date().getFullYear());
  const requestedSort = values(source, "sort")[0];
  const sort: PublicSort = requestedSort === "oldest" || requestedSort === "title-asc"
    ? requestedSort : "latest";
  const rawPage = values(source, "page")[0] ?? "1";
  const page = /^\d+$/.test(rawPage) && Number(rawPage) >= 1 && Number(rawPage) <= 10000
    ? Number(rawPage) : 1;
  return { q, categories, years, sort, page };
}

export function isValidProjectSlug(slug: string): boolean {
  return slug.length <= 180 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}
