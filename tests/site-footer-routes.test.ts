import { describe, expect, it } from "vitest";
import { showsSiteFooter } from "../components/layout/HideOnAuthRoutes";

describe("site footer placement (marketing and editorial pages only)", () => {
  it("shows on marketing, policy and editorial pages", () => {
    for (const path of ["/", "/about", "/guidelines", "/help", "/contact", "/privacy", "/terms", "/categories", "/blog", "/blog/citing-sources", "/opportunities", "/opportunities/national-fair", "/help/publishing", "/help/publishing/how-do-i-submit", "/resources", "/resources/starting-a-project", "/resources/starting-a-project/choosing-a-research-question"]) {
      expect(showsSiteFooter(path), path).toBe(true);
    }
  });

  it("stays off the browsing product, student workspace, auth pages and admin portal", () => {
    for (const path of ["/discover", "/categories/biology", "/projects/solar-dryer", "/dashboard", "/dashboard/saved", "/dashboard/projects/new",
      "/settings", "/login", "/signup", "/forgot-password", "/reset-password", "/admin/reviews", "/admin/login", "/blogger", "/opportunitiesx", "/helpdesk", "/resourcesx"]) {
      expect(showsSiteFooter(path), path).toBe(false);
    }
  });
});
