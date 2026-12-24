import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
const headerValues = new Map<string, string>();
vi.mock("next/headers", () => ({ headers: async () => ({ get: (name: string) => headerValues.get(name.toLowerCase()) ?? null }) }));

import { createClient } from "@supabase/supabase-js";
import { isUnsubscribeToken, parseNewsletterEmail } from "@/lib/newsletter";
import { isRecentlyPublished } from "@/lib/format/recent";
import { subscribeToNewsletter, unsubscribeFromNewsletter } from "../app/actions/newsletter";

const rpc = vi.fn();
const token = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("newsletter input", () => {
  it("normalises valid addresses and rejects bad ones", () => {
    expect(parseNewsletterEmail("  Student@Example.COM ")).toEqual({ email: "student@example.com" });
    expect(parseNewsletterEmail("")).toHaveProperty("error");
    expect(parseNewsletterEmail("no-at-sign.example.com")).toHaveProperty("error");
    expect(parseNewsletterEmail("a b@example.com")).toHaveProperty("error");
    expect(parseNewsletterEmail(`${"a".repeat(250)}@example.com`)).toHaveProperty("error");
    expect(parseNewsletterEmail(42)).toHaveProperty("error");
  });

  it("accepts only UUID unsubscribe tokens", () => {
    expect(isUnsubscribeToken(token)).toBe(true);
    expect(isUnsubscribeToken("not-a-token")).toBe(false);
    expect(isUnsubscribeToken(undefined)).toBe(false);
  });
});

describe("New badge timing", () => {
  const now = Date.parse("2026-12-24T12:00:00Z");
  it("is new for seven days after publication", () => {
    expect(isRecentlyPublished("2026-12-24T08:00:00Z", now)).toBe(true);
    expect(isRecentlyPublished("2026-12-17T12:00:01Z", now)).toBe(true);
    expect(isRecentlyPublished("2026-12-17T12:00:00Z", now)).toBe(false);
    expect(isRecentlyPublished("2026-12-25T00:00:00Z", now)).toBe(false);
    expect(isRecentlyPublished("garbage", now)).toBe(false);
    expect(isRecentlyPublished(null, now)).toBe(false);
  });
});

describe("newsletter actions", () => {
  beforeEach(() => {
    vi.stubEnv("NEWSLETTER_ENABLED", "true");
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-server-secret");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-public-key");
    vi.mocked(createClient).mockReturnValue({ rpc } as never);
    rpc.mockReset();
    headerValues.clear();
    headerValues.set("x-forwarded-for", "192.0.2.42, 10.0.0.1");
  });

  it("refuses when the flag is off, without touching the database", async () => {
    vi.stubEnv("NEWSLETTER_ENABLED", "false");
    const result = await subscribeToNewsletter({ status: "idle" }, form({ email: "a@example.com" }));
    expect(result.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("stores a normalised address with an HMAC rate key, never the raw address", async () => {
    rpc.mockResolvedValue({ error: null });
    const result = await subscribeToNewsletter({ status: "idle" }, form({ email: " A@Example.com " }));
    expect(result).toEqual({ status: "success", message: "Thanks. You're on the list." });
    const [fn, args] = rpc.mock.calls[0];
    expect(fn).toBe("subscribe_newsletter");
    expect(args.subscriber_email).toBe("a@example.com");
    expect(args.request_rate_key).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(args)).not.toContain("192.0.2.42");
  });

  it("pretends success for the bot trap field and stores nothing", async () => {
    const result = await subscribeToNewsletter({ status: "idle" }, form({ email: "a@example.com", website: "spam" }));
    expect(result.status).toBe("success");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects invalid addresses before calling the database", async () => {
    const result = await subscribeToNewsletter({ status: "idle" }, form({ email: "nope" }));
    expect(result.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("reports the hourly limit and hides other database errors", async () => {
    rpc.mockResolvedValueOnce({ error: { code: "P0003" } });
    expect((await subscribeToNewsletter({ status: "idle" }, form({ email: "a@example.com" }))).message).toMatch(/Too many sign-ups/);
    rpc.mockResolvedValueOnce({ error: { code: "XX000", message: "internal detail" } });
    const hidden = await subscribeToNewsletter({ status: "idle" }, form({ email: "a@example.com" }));
    expect(hidden.status).toBe("error");
    expect(hidden.message).not.toContain("internal detail");
  });

  it("fails closed without the server secret", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    expect((await subscribeToNewsletter({ status: "idle" }, form({ email: "a@example.com" }))).status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("unsubscribes only with a valid token", async () => {
    rpc.mockResolvedValue({ error: null });
    expect((await unsubscribeFromNewsletter({ status: "idle" }, form({ token: "bad" }))).status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
    expect((await unsubscribeFromNewsletter({ status: "idle" }, form({ token }))).status).toBe("done");
    expect(rpc).toHaveBeenCalledWith("unsubscribe_newsletter", { token });
  });
});
