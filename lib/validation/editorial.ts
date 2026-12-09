export type EditorialKind = "opportunity" | "blog_post";

export type EditorialInput = {
  id: string | null;
  kind: EditorialKind;
  slug: string;
  title: string;
  summary: string;
  body: string;
  coverAlt: string | null;
  byline: string | null;
  organizer: string | null;
  externalUrl: string | null;
  deadline: string | null;
  eventStartsOn: string | null;
  eventEndsOn: string | null;
  isPublished: boolean;
};

export const EDITORIAL_LIMITS = { slug: 120, title: 140, summary: 320, body: 30000, coverAlt: 200, byline: 80, organizer: 120, externalUrl: 500 } as const;

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isEditorialKind(value: unknown): value is EditorialKind {
  return value === "opportunity" || value === "blog_post";
}

export function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, EDITORIAL_LIMITS.slug).replace(/-$/, "");
}

function optionalText(value: unknown, max: number, label: string): { value: string | null } | { error: string } {
  if (value === null || value === undefined || value === "") return { value: null };
  if (typeof value !== "string") return { error: `${label} must be text.` };
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (trimmed.length > max) return { error: `${label} must be ${max} characters or fewer.` };
  return { value: trimmed || null };
}

function optionalDate(value: unknown, label: string): { value: string | null } | { error: string } {
  if (value === null || value === undefined || value === "") return { value: null };
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return { error: `${label} must be a valid date.` };
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return { error: `${label} must be a valid date.` };
  return { value };
}

/** Only absolute HTTPS links to external sites are allowed for official opportunity pages. */
export function parseExternalUrl(value: unknown): { value: string | null } | { error: string } {
  if (value === null || value === undefined || value === "") return { value: null };
  if (typeof value !== "string" || value.length > EDITORIAL_LIMITS.externalUrl) return { error: "Official link must be a valid https:// address." };
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !url.hostname.includes(".") || url.username || url.password) return { error: "Official link must be a valid https:// address." };
    return { value: url.toString() };
  } catch {
    return { error: "Official link must be a valid https:// address." };
  }
}

export function parseEditorialInput(raw: unknown): { value: EditorialInput } | { error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { error: "Enter valid post details." };
  const data = raw as Record<string, unknown>;
  const id = data.id === null || data.id === undefined ? null : data.id;
  if (id !== null && (typeof id !== "string" || !uuid.test(id))) return { error: "Post was not found." };
  if (!isEditorialKind(data.kind)) return { error: "Choose a valid post type." };
  const kind = data.kind;

  const title = typeof data.title === "string" ? data.title.trim().replace(/\s+/g, " ") : "";
  if (!title || title.length > EDITORIAL_LIMITS.title) return { error: `Title must be 1–${EDITORIAL_LIMITS.title} characters.` };
  if (typeof data.slug !== "string" || !data.slug || data.slug.length > EDITORIAL_LIMITS.slug || !slugPattern.test(data.slug)) {
    return { error: "Web address must use lowercase letters, numbers and single hyphens." };
  }
  const summary = typeof data.summary === "string" ? data.summary.trim().replace(/\s+/g, " ") : "";
  if (!summary || summary.length > EDITORIAL_LIMITS.summary) return { error: `Summary must be 1–${EDITORIAL_LIMITS.summary} characters.` };
  if (typeof data.body !== "string" || data.body.length > EDITORIAL_LIMITS.body) return { error: `Body must be ${EDITORIAL_LIMITS.body} characters or fewer.` };
  const body = data.body.replace(/\r\n?/g, "\n").trim();
  if (typeof data.isPublished !== "boolean") return { error: "Choose whether the post is published." };
  if (data.isPublished && body.length < 20) return { error: "Add at least a short body before publishing." };

  const coverAlt = optionalText(data.coverAlt, EDITORIAL_LIMITS.coverAlt, "Image description");
  if ("error" in coverAlt) return coverAlt;
  const byline = optionalText(data.byline, EDITORIAL_LIMITS.byline, "Byline");
  if ("error" in byline) return byline;

  let organizer: { value: string | null } = { value: null };
  let externalUrl: { value: string | null } = { value: null };
  let deadline: { value: string | null } = { value: null };
  let eventStartsOn: { value: string | null } = { value: null };
  let eventEndsOn: { value: string | null } = { value: null };
  if (kind === "opportunity") {
    const o = optionalText(data.organizer, EDITORIAL_LIMITS.organizer, "Organiser");
    if ("error" in o) return o;
    const u = parseExternalUrl(data.externalUrl);
    if ("error" in u) return u;
    const d = optionalDate(data.deadline, "Deadline");
    if ("error" in d) return d;
    const s = optionalDate(data.eventStartsOn, "Start date");
    if ("error" in s) return s;
    const e = optionalDate(data.eventEndsOn, "End date");
    if ("error" in e) return e;
    if (s.value && e.value && e.value < s.value) return { error: "End date must be on or after the start date." };
    organizer = o; externalUrl = u; deadline = d; eventStartsOn = s; eventEndsOn = e;
  } else if ([data.organizer, data.externalUrl, data.deadline, data.eventStartsOn, data.eventEndsOn].some(value => value !== null && value !== undefined && value !== "")) {
    return { error: "Blog posts do not have event details." };
  }

  return { value: {
    id, kind, slug: data.slug, title, summary, body,
    coverAlt: coverAlt.value, byline: kind === "blog_post" ? byline.value : null,
    organizer: organizer.value, externalUrl: externalUrl.value, deadline: deadline.value,
    eventStartsOn: eventStartsOn.value, eventEndsOn: eventEndsOn.value, isPublished: data.isPublished,
  } };
}
