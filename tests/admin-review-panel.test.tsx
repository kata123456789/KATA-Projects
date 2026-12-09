import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
import { ReviewDecisionPanel } from "@/components/admin/ReviewDecisionPanel";

describe("review decision presentation", () => {
  it("starts with deliberate actions and shows no confirmation until one is selected", () => {
    const html = renderToStaticMarkup(<ReviewDecisionPanel revisionId="revision" pending previous={null} />);
    expect(html).toContain("Approve");
    expect(html).toContain("Request Changes");
    expect(html).toContain("Reject");
    expect(html).not.toContain("Confirm Approve");
    const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    expect(css).toMatch(/@media \(max-width: 800px\)[^\n]*\.admin-review-footer \{ grid-template-columns: 1fr; \}/);
  });

  it("makes a completed decision read only", () => {
    const html = renderToStaticMarkup(<ReviewDecisionPanel revisionId="revision" pending={false}
      previous={{ decision: "changes_requested", feedback: "Explain the measurements.", reviewedAt: "2026-10-22" }} />);
    expect(html).toContain("Explain the measurements.");
    expect(html).toContain("No further decision");
    expect(html).not.toContain("<button");
  });
});
