const formatter = new Intl.DateTimeFormat("en-ZW", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Formats a date-only value (YYYY-MM-DD) without shifting it across time zones. */
export function formatDay(value: string | null): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : formatter.format(date);
}

export function formatTimestamp(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat("en-ZW", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Harare" }).format(date);
}

export function eventRange(start: string | null, end: string | null): string | null {
  const a = formatDay(start);
  const b = formatDay(end);
  if (a && b && start !== end) return `${a} – ${b}`;
  return a ?? b;
}

/** Today's date in Harare as YYYY-MM-DD, for comparing with deadlines. */
export function harareToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Harare", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function deadlineLabel(deadline: string | null, now = new Date()): { text: string; closed: boolean } | null {
  const formatted = formatDay(deadline);
  if (!formatted || !deadline) return null;
  const closed = deadline < harareToday(now);
  return { text: closed ? `Closed ${formatted}` : `Apply by ${formatted}`, closed };
}
