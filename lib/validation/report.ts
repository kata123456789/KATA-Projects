export const REPORT_REASONS = ["privacy", "copyright", "unsafe", "spam", "other"] as const;
export type ReportReason = typeof REPORT_REASONS[number];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validUuid(value: string): boolean { return uuid.test(value); }

export function parseReport(value: unknown): { reason: ReportReason; details: string | null } | { error: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "Choose a report reason." };
  const row = value as Record<string, unknown>;
  if (typeof row.website === "string" && row.website.trim()) return { error: "Report could not be submitted." };
  if (!REPORT_REASONS.some(reason => reason === row.reason)) return { error: "Choose a report reason." };
  if (row.details !== undefined && typeof row.details !== "string") return { error: "Enter valid report details." };
  const details = typeof row.details === "string" ? row.details.trim() : "";
  if (details.length > 2000 || (details.length > 0 && details.length < 10) || (row.reason === "other" && !details)) {
    return { error: "Details must be 10–2000 characters when provided; they are required for Other." };
  }
  return { reason: row.reason as ReportReason, details: details || null };
}

export function parseAdminReason(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const reason = value.trim();
  return reason.length >= 10 && reason.length <= 2000 && /[a-z].*[a-z].*[a-z]/i.test(reason) ? reason : null;
}
