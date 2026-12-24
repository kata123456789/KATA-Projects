"use server";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { isUnsubscribeToken, newsletterEnabled, parseNewsletterEmail } from "@/lib/newsletter";

export type NewsletterState = { status: "idle" | "success" | "error"; message?: string };

const UNAVAILABLE = "Sign-ups are unavailable right now. Please try again later.";

function serviceClient(secret: string) {
  return createClient(getSupabasePublicConfig().url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function subscribeToNewsletter(_previous: NewsletterState, form: FormData): Promise<NewsletterState> {
  if (!newsletterEnabled()) return { status: "error", message: UNAVAILABLE };
  // Hidden field that people never see; bots that fill it get the normal success reply and nothing is stored.
  if (typeof form.get("website") === "string" && String(form.get("website")).length > 0) {
    return { status: "success", message: "Thanks. You're on the list." };
  }
  const parsed = parseNewsletterEmail(form.get("email"));
  if ("error" in parsed) return { status: "error", message: parsed.error };

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return { status: "error", message: UNAVAILABLE };
  // Same trust rule as guest reports: the deployment proxy must overwrite this header.
  // A missing or invalid value falls into one shared bucket, so limits fail closed.
  const address = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const rateKey = createHmac("sha256", secret).update(`newsletter:${isIP(address) ? address : "unknown"}`).digest("hex");

  try {
    const { error } = await serviceClient(secret).rpc("subscribe_newsletter", { subscriber_email: parsed.email, request_rate_key: rateKey });
    if (error?.code === "P0003") return { status: "error", message: "Too many sign-ups from this connection. Please try again in an hour." };
    if (error?.code === "22023") return { status: "error", message: "Enter a valid email address, like name@example.com." };
    if (error) return { status: "error", message: UNAVAILABLE };
  } catch {
    return { status: "error", message: UNAVAILABLE };
  }
  // The same reply whether or not the address was already subscribed.
  return { status: "success", message: "Thanks. You're on the list." };
}

export type UnsubscribeState = { status: "idle" | "done" | "error"; message?: string };

export async function unsubscribeFromNewsletter(_previous: UnsubscribeState, form: FormData): Promise<UnsubscribeState> {
  const token = form.get("token");
  if (!isUnsubscribeToken(token)) return { status: "error", message: "This unsubscribe link is not valid." };
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return { status: "error", message: "Unsubscribing is unavailable right now. Please try again later." };
  try {
    const { error } = await serviceClient(secret).rpc("unsubscribe_newsletter", { token });
    if (error) return { status: "error", message: "Unsubscribing is unavailable right now. Please try again later." };
  } catch {
    return { status: "error", message: "Unsubscribing is unavailable right now. Please try again later." };
  }
  return { status: "done", message: "You're unsubscribed. You won't get any more newsletter emails." };
}
