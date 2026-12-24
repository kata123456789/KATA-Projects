/** How long a project shows the "New" badge after it is published. */
export const NEW_PROJECT_DAYS = 7;

/** True when an ISO timestamp falls within the last `days` days (and not in the future). */
export function isRecentlyPublished(iso: string | null | undefined, now: number, days = NEW_PROJECT_DAYS): boolean {
  if (!iso) return false;
  const published = Date.parse(iso);
  if (Number.isNaN(published)) return false;
  const age = now - published;
  return age >= 0 && age < days * 24 * 60 * 60 * 1000;
}
