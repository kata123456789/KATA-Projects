import { afterEach, describe, expect, it } from "vitest";
import { LEGAL_DETAILS, legalPagesReady, missingLegalDetails } from "@/lib/legal";

const original = { ...LEGAL_DETAILS };
afterEach(() => { Object.assign(LEGAL_DETAILS, original); });

describe("legal page readiness", () => {
  it("stays a noindexed draft until every detail is filled and legal review is complete", () => {
    expect(legalPagesReady()).toBe(false);
    for (const key of missingLegalDetails()) Object.assign(LEGAL_DETAILS, { [key]: "Filled" });
    expect(missingLegalDetails()).toEqual([]);
    expect(legalPagesReady()).toBe(false);
    LEGAL_DETAILS.legalReviewComplete = true;
    expect(legalPagesReady()).toBe(true);
    LEGAL_DETAILS.governingLaw = null;
    expect(legalPagesReady()).toBe(false);
  });
});
