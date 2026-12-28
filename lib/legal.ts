/**
 * Facts the Privacy and Terms pages need that only the owner (with legal advice) can supply.
 *
 * Each `null` renders as a highlighted blank on /privacy and /terms. While any value is
 * missing, or `legalReviewComplete` is false, both pages show a draft notice and are excluded
 * from search engines. Fill every value, have a qualified lawyer approve the text, then set
 * `legalReviewComplete: true` — the notice disappears and the pages become indexable.
 *
 * Only enter verified facts. Never guess a name, address, jurisdiction or deadline.
 */
export const LEGAL_DETAILS = {
  /** Legal name of the person or organisation that runs the archive, e.g. "Jane Doe" or "Ambition Archive Trust". */
  operatorName: null as string | null,
  /** Where the operator is based (city and country), e.g. "Harare, Zimbabwe". */
  operatorLocation: null as string | null,
  /** A monitored inbox for privacy and legal requests, e.g. "privacy@theambitionarchive.org". */
  contactEmail: null as string | null,
  /** The country whose law governs the Terms, e.g. "Zimbabwe". */
  governingLaw: null as string | null,
  /** The data protection authority people can complain to, with a link if possible. */
  dataProtectionAuthority: null as string | null,
  /** How many days you commit to answering a privacy request within, e.g. "30". */
  requestResponseDays: null as string | null,
  /** How long contact messages are kept after they are handled, e.g. "12 months". */
  contactMessageRetention: null as string | null,
  /** How long private review history, reports and audit records are kept after a project or account is deleted, e.g. "2 years". */
  moderationRecordRetention: null as string | null,
  /** The date these versions take effect, e.g. "1 February 2027". */
  effectiveDate: null as string | null,
  /** Set to true only after a qualified lawyer has approved the final Privacy and Terms text. */
  legalReviewComplete: false,
};

export type LegalDetailKey = Exclude<keyof typeof LEGAL_DETAILS, "legalReviewComplete">;

export function missingLegalDetails(): LegalDetailKey[] {
  return (Object.keys(LEGAL_DETAILS) as (keyof typeof LEGAL_DETAILS)[])
    .filter((key): key is LegalDetailKey => key !== "legalReviewComplete" && !LEGAL_DETAILS[key]);
}

export function legalPagesReady(): boolean {
  return LEGAL_DETAILS.legalReviewComplete && missingLegalDetails().length === 0;
}
