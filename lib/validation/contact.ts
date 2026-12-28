export const CONTACT_TOPICS = ["general", "project_help", "account", "privacy", "partnership", "other"] as const;
export type ContactTopic = typeof CONTACT_TOPICS[number];

export const CONTACT_TOPIC_LABELS: Record<ContactTopic, string> = {
  general: "General question",
  project_help: "Help with a project",
  account: "Account or sign-in",
  privacy: "Privacy or data request",
  partnership: "Schools and partnerships",
  other: "Something else",
};

export const CONTACT_LIMITS = { name: 100, email: 254, messageMin: 20, messageMax: 5000 } as const;

/** Mirrors the database check; deliverability is not verified. */
const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ContactMessage = { name: string; email: string; topic: ContactTopic; message: string };
export type ContactFieldErrors = Partial<Record<"name" | "email" | "topic" | "message", string>>;

export function parseContactMessage(value: unknown): ContactMessage | { error: string; fields: ContactFieldErrors } {
  const invalid = (fields: ContactFieldErrors) => ({ error: "Check the highlighted fields and try again.", fields });
  if (!value || typeof value !== "object" || Array.isArray(value)) return invalid({});
  const row = value as Record<string, unknown>;
  // Honeypot: a hidden field people never fill in.
  if (typeof row.website === "string" && row.website.trim()) return { error: "Message could not be sent.", fields: {} };
  const text = (key: string) => typeof row[key] === "string" ? (row[key] as string).trim() : "";
  const name = text("name").replace(/\s+/g, " ");
  const email = text("email").toLowerCase();
  const message = text("message");
  const fields: ContactFieldErrors = {};
  if (!name) fields.name = "Enter your name.";
  else if (name.length > CONTACT_LIMITS.name) fields.name = `Use ${CONTACT_LIMITS.name} characters or fewer.`;
  if (!email || email.length > CONTACT_LIMITS.email || !emailShape.test(email)) fields.email = "Enter a valid email address.";
  if (!CONTACT_TOPICS.some(topic => topic === row.topic)) fields.topic = "Choose a topic.";
  if (message.length < CONTACT_LIMITS.messageMin) fields.message = `Write at least ${CONTACT_LIMITS.messageMin} characters.`;
  else if (message.length > CONTACT_LIMITS.messageMax) fields.message = `Use ${CONTACT_LIMITS.messageMax.toLocaleString("en")} characters or fewer.`;
  if (Object.keys(fields).length) return invalid(fields);
  return { name, email, topic: row.topic as ContactTopic, message };
}
