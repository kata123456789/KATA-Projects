import { describe, expect, it } from "vitest";
import { loginReturnHref, safeReturnPath } from "../lib/auth/return-path";

describe("safeReturnPath", () => {
  it("accepts internal paths and preserves query strings", () => {
    expect(safeReturnPath("/dashboard/projects/new?step=media")).toBe("/dashboard/projects/new?step=media");
  });

  it.each(["https://example.org", "//example.org", "/\\example.org", "javascript:alert(1)", "\n/example", null, ["/dashboard"]])("rejects unsafe return value %s", value => {
    expect(safeReturnPath(value)).toBe("/dashboard");
  });

  it("builds a safe guest bookmark return destination", () => {
    expect(loginReturnHref("/discover?q=solar&page=2")).toBe("/login?next=%2Fdiscover%3Fq%3Dsolar%26page%3D2");
    expect(loginReturnHref("//evil.example/path")).toBe("/login?next=%2Fdashboard");
  });
});
