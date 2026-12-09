import { describe, expect, it } from "vitest";
import { relativeTimeFrom } from "../lib/format/relative-time";
import { categoryArtFor } from "../lib/format/category-art";

describe("card relative time", () => {
  const now = new Date("2026-11-30T12:00:00.000Z");
  it("formats past publication times in the largest whole unit", () => {
    expect(relativeTimeFrom("2026-11-11T12:00:00.000Z", now)).toBe("2 weeks ago");
    expect(relativeTimeFrom("2026-11-29T11:00:00.000Z", now)).toBe("yesterday");
    expect(relativeTimeFrom("2026-11-30T09:00:00.000Z", now)).toBe("3 hours ago");
    expect(relativeTimeFrom("2026-11-30T11:59:30.000Z", now)).toBe("just now");
    expect(relativeTimeFrom("2025-10-01T00:00:00.000Z", now)).toBe("last year");
  });
  it("returns an empty label for invalid input", () => {
    expect(relativeTimeFrom("not a date", now)).toBe("");
  });
});

describe("category art", () => {
  it("maps only supplied illustrations and falls back for others", () => {
    expect(categoryArtFor("chemistry")).toBe("/design/category-chemistry.png");
    expect(categoryArtFor("biology")).toBeNull();
    expect(categoryArtFor("mathematics")).toBeNull();
  });
});
