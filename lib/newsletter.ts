/** The homepage sign-up shows only once the newsletter migration is applied and this flag is set. */
export function newsletterEnabled() {
  return process.env.NEWSLETTER_ENABLED === "true";
}

const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Normalises a sign-up address the same way the database constraint does. */
export function parseNewsletterEmail(value: unknown): { email: string } | { error: string } {
  if (typeof value !== "string") return { error: "Enter your email address." };
  const email = value.trim().toLowerCase();
  if (!email) return { error: "Enter your email address." };
  if (email.length > 254 || !EMAIL_SHAPE.test(email) || /[\p{Cc}\p{Cf}]/u.test(email)) return { error: "Enter a valid email address, like name@example.com." };
  return { email };
}

export function isUnsubscribeToken(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}
