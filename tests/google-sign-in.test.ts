import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
}));

import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signInWithGoogle } from "../app/actions/auth";
import { GET as callback } from "../app/auth/callback/route";
import { loginErrorCode } from "../lib/auth/google";

const serverClient = vi.mocked(createSupabaseServerClient);
const userId = "22222222-2222-4222-8222-222222222222";

function client(options: { profile?: { role: string; account_status: string } | null; exchangeError?: boolean; oauthUrl?: string | null } = {}) {
  const signOut = vi.fn(async () => ({ error: null }));
  const signInWithOAuth = vi.fn<(args: unknown) => Promise<unknown>>(async () => ({ data: { url: options.oauthUrl ?? null }, error: options.oauthUrl ? null : { message: "nope" } }));
  const exchangeCodeForSession = vi.fn(async () => options.exchangeError
    ? { data: { user: null, session: null }, error: { message: "bad code" } }
    : { data: { user: { id: userId }, session: {} }, error: null });
  const query = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => ({ data: options.profile ?? null, error: null })) };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  const value = { auth: { signOut, signInWithOAuth, exchangeCodeForSession }, from: vi.fn(() => query) };
  serverClient.mockResolvedValue(value as never);
  return { signOut, signInWithOAuth, exchangeCodeForSession };
}

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

async function call(query: string) {
  const response = await callback(new NextRequest(`https://archive.test/auth/callback?${query}`));
  const location = new URL(response.headers.get("location")!);
  return `${location.pathname}${location.search}`;
}

beforeEach(() => {
  serverClient.mockReset();
  process.env.APP_URL = "https://archive.test";
  process.env.GOOGLE_SIGN_IN_ENABLED = "true";
});

describe("starting Google sign-in", () => {
  it("redirects to the provider with a callback that keeps only a safe local return path", async () => {
    const { signInWithOAuth } = client({ oauthUrl: "https://project.supabase.co/auth/v1/authorize?provider=google" });
    await expect(signInWithGoogle(form({ next: "https://evil.example/steal" })))
      .rejects.toThrow("redirect:https://project.supabase.co/auth/v1/authorize?provider=google");
    expect(signInWithOAuth).toHaveBeenCalledWith(expect.objectContaining({
      provider: "google",
      options: expect.objectContaining({ redirectTo: "https://archive.test/auth/callback?flow=oauth&next=%2Fdashboard" }),
    }));
  });

  it("does nothing with Supabase while the flag is off", async () => {
    process.env.GOOGLE_SIGN_IN_ENABLED = "false";
    const { signInWithOAuth } = client({ oauthUrl: "https://project.supabase.co/x" });
    await expect(signInWithGoogle(form({ next: "/dashboard/saved" }))).rejects.toThrow("redirect:/login?error=google&next=%2Fdashboard%2Fsaved");
    expect(signInWithOAuth).not.toHaveBeenCalled();
  });

  it("returns to /login with an error when Supabase refuses", async () => {
    client({ oauthUrl: null });
    await expect(signInWithGoogle(form({}))).rejects.toThrow("redirect:/login?error=google&next=%2Fdashboard");
  });
});

describe("Google OAuth callback", () => {
  it("admits an active student and returns to the requested page", async () => {
    const { signOut } = client({ profile: { role: "student", account_status: "active" } });
    expect(await call("flow=oauth&code=abc&next=%2Fdashboard%2Fsaved")).toBe("/dashboard/saved");
    expect(signOut).not.toHaveBeenCalled();
  });

  it("ends a student-cookie session for an admin account, local scope only", async () => {
    const { signOut } = client({ profile: { role: "admin", account_status: "active" } });
    expect(await call("flow=oauth&code=abc")).toBe("/login?error=admin&next=%2Fdashboard");
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("refuses suspended or missing profiles", async () => {
    const suspended = client({ profile: { role: "student", account_status: "suspended" } });
    expect(await call("flow=oauth&code=abc")).toBe("/login?error=unavailable&next=%2Fdashboard");
    expect(suspended.signOut).toHaveBeenCalledWith();
    client({ profile: null });
    expect(await call("flow=oauth&code=abc")).toBe("/login?error=unavailable&next=%2Fdashboard");
  });

  it("sends cancellations, provider errors and bad codes back to /login", async () => {
    const { exchangeCodeForSession } = client();
    expect(await call("flow=oauth&error=access_denied&error_description=User+cancelled")).toBe("/login?error=google&next=%2Fdashboard");
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
    client({ exchangeError: true });
    expect(await call("flow=oauth&code=bad")).toBe("/login?error=google&next=%2Fdashboard");
  });

  it("never follows an external return path", async () => {
    client({ profile: { role: "student", account_status: "active" } });
    expect(await call("flow=oauth&code=abc&next=%2F%2Fevil.example")).toBe("/dashboard");
  });
});

describe("login error codes", () => {
  it("accepts only known codes", () => {
    expect(loginErrorCode("google")).toBe("google");
    expect(loginErrorCode("admin")).toBe("admin");
    expect(loginErrorCode("constructor")).toBeNull();
    expect(loginErrorCode("<script>")).toBeNull();
    expect(loginErrorCode(["google"])).toBeNull();
  });
});
