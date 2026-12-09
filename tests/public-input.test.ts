import { describe, expect, it } from "vitest";
import { isValidProjectSlug, parsePublicProjectFilters } from "../lib/data/public-input";
import { clearBrowseFilters, editedFilters } from "../components/browse/types";

describe("public project URL inputs", () => {
  it("defaults safely", () => {
    expect(parsePublicProjectFilters(new URLSearchParams())).toEqual({
      q: "", categories: [], years: [], sort: "latest", page: 1,
    });
  });

  it("normalizes repeated and comma-separated filters", () => {
    const params = new URLSearchParams("q=%20solar+++water%20&category=biology,chemistry&category=biology&year=2025,2026&year=2025&sort=title-asc&page=2");
    expect(parsePublicProjectFilters(params)).toEqual({
      q: "solar water", categories: ["biology", "chemistry"],
      years: [2025, 2026], sort: "title-asc", page: 2,
    });
  });

  it("drops malformed values and bounds pagination", () => {
    const filters = parsePublicProjectFilters(new URLSearchParams(
      "category=biology,not%2Fsafe&year=1999,2026,2101,garbage&sort=untrusted&page=999999999999",
    ));
    expect(filters).toEqual({
      q: "", categories: ["biology"], years: [2026], sort: "latest", page: 1,
    });
    expect(isValidProjectSlug("solar-charger-abc123")).toBe(true);
    expect(isValidProjectSlug("../draft")).toBe(false);
  });

  it("ignores years after the current calendar year", () => {
    const filters = parsePublicProjectFilters(new URLSearchParams(`year=${new Date().getFullYear()},2099`));
    expect(filters.years).toEqual([new Date().getFullYear()]);
  });

  it("resets page on filter and sort changes and clears optional filters", () => {
    const current = parsePublicProjectFilters(new URLSearchParams("q=water&category=biology,chemistry&year=2024,2025&sort=oldest&page=3"));
    expect(editedFilters(current, { years: [2025] }).page).toBe(1);
    expect(editedFilters(current, { sort: "title-asc" }).page).toBe(1);
    expect(clearBrowseFilters(current)).toEqual({ q: "", categories: [], years: [], sort: "latest", page: 1 });
    expect(clearBrowseFilters(current, "biology")).toEqual({
      q: "", categories: ["biology"], years: [], sort: "latest", page: 1,
    });
  });
});
