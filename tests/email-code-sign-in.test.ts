import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
}));

import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requestEmailCode, verifyEmailCode } from "../app/actions/auth";
import { GET as callback } from "../app/auth/callback/route";
import { GET as confirm } from "../app/auth/confirm/route";

const serverClient = vi.mocked(createSupabaseServerClient);
const userId = "33333333-3333-4333-8333-333333333333";
type Profile = { role: string; account_status: string } | null;

function client(options: { profile?: Profile; otpError?: { status?: number; code?: string } | null; verifyError?: boolean } = {}) {
  const signOut = vi.fn(async () => ({ error: null }));
  const signInWithOtp = vi.fn<(args: unknown) => Promise<unknown>>(async () => ({ data: {}, error: options.otpError ?? null }));
  const verifyOtp = vi.fn<(args: unknown) => Promise<unknown>>(async () => options.verifyError
    ? { data: { user: null, session: null }, error: { message: "expired" } }
    : { data: { user: { id: userId }, session: {} }, error: null });
  const exchangeCodeForSession = vi.fn(async () => ({ data: { user: { id: userId }, session: {} }, error: null }));
  const query = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => ({ data: options.profile === undefined ? { role: "student", account_status: "active" } : options.profile, error: null })) };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  serverClient.mockResolvedValue({ auth: { signOut, signInWithOtp, verifyOtp, exchangeCodeForSession }, from: vi.fn(() => query) } as never);
  return { signOut, signInWithOtp, verifyOtp, exchangeCodeForSession };
}

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

async function location(handler: (request: NextRequest) => Promise<Response>, url: string) {
  const response = await handler(new NextRequest(url));
  const target = new URL(response.headers.get("location")!);
  return `${target.pathname}${target.search}`;
}

beforeEach(() => {
  serverClient.mockReset();
  process.env.APP_URL = "https://archive.test";
});

describe("requesting an email code", () => {
  it("sends a code and link that can create a student account, keeping only a safe return path", async () => {
    const { signInWithOtp } = client();
    const result = await requestEmailCode({}, form({ email: " New@Example.org ", next: "https://evil.example" }));
    expect(result).toMatchObject({ email: "new@example.org" });
    expect(result.sentAt).toEqual(expect.any(Number));
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "new@example.org",
      options: { shouldCreateUser: true, emailRedirectTo: "https://archive.test/auth/callback?flow=email&next=%2Fdashboard" },
    });
  });

  it("validates the address before contacting Supabase", async () => {
    const { signInWithOtp } = client();
    expect(await requestEmailCode({}, form({ email: "not-an-email" }))).toMatchObject({ field: "email" });
    expect(signInWithOtp).not.toHaveBeenCalled();
  });

  it("explains rate limits and hides other failures", async () => {
    client({ otpError: { status: 429, code: "over_email_send_rate_limit" } });
    expect((await requestEmailCode({}, form({ email: "a@example.org" }))).error).toMatch(/Wait a minute/);
    client({ otpError: { status: 500 } });
    const failed = await requestEmailCode({}, form({ email: "a@example.org" }));
    expect(failed.error).toMatch(/couldn’t send/);
    expect(failed.email).toBeUndefined();
  });
});

describe("verifying an email code", () => {
  it("signs a student in and returns to the requested page", async () => {
    const { verifyOtp, signOut } = client();
    await expect(verifyEmailCode({}, form({ email: "s@example.org", code: "123 456", next: "/dashboard/saved" })))
      .rejects.toThrow("redirect:/dashboard/saved");
    expect(verifyOtp).toHaveBeenCalledWith({ email: "s@example.org", token: "123456", type: "email" });
    expect(signOut).not.toHaveBeenCalled();
  });

  it("rejects malformed and wrong codes", async () => {
    const { verifyOtp } = client({ verifyError: true });
    expect(await verifyEmailCode({}, form({ email: "s@example.org", code: "12ab" }))).toMatchObject({ field: "code" });
    expect(verifyOtp).not.toHaveBeenCalled();
    expect((await verifyEmailCode({}, form({ email: "s@example.org", code: "000000" }))).error).toMatch(/incorrect or has expired/);
  });

  it("refuses admin and suspended accounts", async () => {
    const admin = client({ profile: { role: "admin", account_status: "active" } });
    expect(await verifyEmailCode({}, form({ email: "a@example.org", code: "123456" }))).toMatchObject({ adminPortal: true });
    expect(admin.signOut).toHaveBeenCalledWith({ scope: "local" });
    const suspended = client({ profile: { role: "student", account_status: "suspended" } });
    expect((await verifyEmailCode({}, form({ email: "s@example.org", code: "123456" }))).error).toMatch(/unavailable/);
    expect(suspended.signOut).toHaveBeenCalledWith();
  });
});

describe("emailed sign-in link", () => {
  it("verifies the token hash, gates the session and follows only a safe path", async () => {
    const { verifyOtp } = client();
    expect(await location(callback, "https://archive.test/auth/callback?flow=email&next=%2Fdashboard%2Fsaved&token_hash=pkce_abc&type=email")).toBe("/dashboard/saved");
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "pkce_abc", type: "email" });
    client();
    expect(await location(callback, "https://archive.test/auth/callback?flow=email&next=%2F%2Fevil.example&token_hash=x&type=email")).toBe("/dashboard");
  });

  it("accepts a same-browser PKCE code", async () => {
    const { exchangeCodeForSession } = client();
    expect(await location(callback, "https://archive.test/auth/callback?flow=email&code=abc")).toBe("/dashboard");
    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
  });

  it("sends expired links and admin accounts back to /login", async () => {
    client({ verifyError: true });
    expect(await location(callback, "https://archive.test/auth/callback?flow=email&token_hash=x&type=email")).toBe("/login?error=link&next=%2Fdashboard");
    const admin = client({ profile: { role: "admin", account_status: "active" } });
    expect(await location(callback, "https://archive.test/auth/callback?flow=email&token_hash=x&type=email")).toBe("/login?error=admin&next=%2Fdashboard");
    expect(admin.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("gates links on /auth/confirm as well, without touching password recovery", async () => {
    const admin = client({ profile: { role: "admin", account_status: "active" } });
    expect(await location(confirm, "https://archive.test/auth/confirm?token_hash=x&type=email")).toBe("/login?error=admin");
    expect(admin.signOut).toHaveBeenCalledWith({ scope: "local" });
    const recovery = client({ profile: { role: "admin", account_status: "active" } });
    expect(await location(confirm, "https://archive.test/auth/confirm?token_hash=x&type=recovery")).toBe("/reset-password");
    expect(recovery.signOut).not.toHaveBeenCalled();
  });
});
