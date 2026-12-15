import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/components/auth/AccountSettingsForm", () => ({
  AccountSettingsForm: ({ displayName, email }: { displayName: string; email: string }) => <div data-name={displayName} data-email={email} />,
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }) }));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import SettingsPage from "../app/settings/page";
import { changeAccountPassword, saveDisplayName } from "../app/actions/settings";
import { logOut } from "../app/actions/auth";

const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const clientMock = vi.mocked(createSupabaseServerClient);

function form(fields: Record<string, string>) {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.set(key, value));
  return data;
}

function fakeClient({ signedIn = true, active = true, failUpdate = false } = {}) {
  const profile = { id: owner, display_name: "First name", role: "student", account_status: active ? "active" : "suspended" };
  const published = { author_byline: "Approved author" };
  const state = { profile, published };
  const updateUser = vi.fn(async () => ({ error: null }));
  const signOut = vi.fn(async () => ({ error: null }));
  const update = vi.fn((patch: Record<string, unknown>) => {
    const q = {
      eq: vi.fn((_column: string, id: string) => {
        if (id === owner && !failUpdate) Object.assign(profile, patch);
        return q;
      }),
      select: vi.fn(() => q),
      single: vi.fn(async () => failUpdate ? { data: null, error: { message: "denied" } } : { data: { display_name: profile.display_name }, error: null }),
    };
    return q;
  });
  const select = vi.fn(() => {
    const q = { eq: vi.fn(() => q), maybeSingle: vi.fn(async () => ({ data: profile, error: null })) };
    return q;
  });
  const from = vi.fn(() => ({ select, update }));
  const client = {
    auth: { getUser: vi.fn(async () => ({ data: { user: signedIn ? { id: owner, email: "student@example.test" } : null }, error: null })), updateUser, signOut },
    from,
  };
  return { client, state, update, updateUser, signOut, from };
}

describe("account settings", () => {
  beforeEach(() => clientMock.mockReset());

  it("redirects unauthenticated visitors before reading a profile", async () => {
    const fake = fakeClient({ signedIn: false });
    clientMock.mockResolvedValue(fake.client as never);
    await expect(SettingsPage()).rejects.toThrow("redirect:/login?next=/settings");
    expect(fake.from).not.toHaveBeenCalled();
  });

  it("persists the optional name and leaves role and approved byline untouched", async () => {
    const fake = fakeClient();
    clientMock.mockResolvedValue(fake.client as never);
    const submitted = form({ displayName: "  New   pseudonym ", role: "admin", id: other, author_byline: "Changed" });
    const result = await saveDisplayName({}, submitted);
    expect(result.displayName).toBe("New pseudonym");
    expect(fake.update).toHaveBeenCalledWith({ display_name: "New pseudonym" });
    expect(fake.state.profile.role).toBe("student");
    expect(fake.state.published.author_byline).toBe("Approved author");
    const html = renderToStaticMarkup(await SettingsPage());
    expect(html).toContain('data-name="New pseudonym"');
    // Navigation lives in the header avatar menu; the settings page has no sidebar of links.
    expect(html).not.toContain('href="/dashboard/saved"');
    expect(html).toContain('data-email="student@example.test"');
    expect((await saveDisplayName({}, form({ displayName: "   " }))).displayName).toBe("");
    expect(fake.state.profile.display_name).toBeNull();
  });

  it("rejects invalid names, inactive accounts and failed writes", async () => {
    const fake = fakeClient();
    clientMock.mockResolvedValue(fake.client as never);
    expect((await saveDisplayName({}, form({ displayName: "x".repeat(61) }))).error).toMatch(/60/);
    expect((await saveDisplayName({}, form({ displayName: "a\nb" }))).error).toMatch(/one line/);
    expect(fake.update).not.toHaveBeenCalled();
    const inactive = fakeClient({ active: false });
    clientMock.mockResolvedValue(inactive.client as never);
    expect((await saveDisplayName({}, form({ displayName: "Valid" }))).error).toMatch(/unavailable/);
    expect(inactive.update).not.toHaveBeenCalled();
    const denied = fakeClient({ failUpdate: true });
    clientMock.mockResolvedValue(denied.client as never);
    expect((await saveDisplayName({}, form({ displayName: "Valid" }))).error).toMatch(/Could not save/);
  });

  it("changes password through Auth with current password and handles failures", async () => {
    const fake = fakeClient();
    clientMock.mockResolvedValue(fake.client as never);
    const data = form({ currentPassword: "old-password", newPassword: "new-password", confirmPassword: "new-password" });
    expect((await changeAccountPassword({}, data)).success).toBe("Password changed.");
    expect(fake.updateUser).toHaveBeenCalledWith({ password: "new-password", current_password: "old-password" });
    expect((await changeAccountPassword({}, form({ currentPassword: "old", newPassword: "new-password", confirmPassword: "other" }))).error).toMatch(/match/);
    fake.updateUser.mockResolvedValueOnce({ error: { message: "bad password" } } as never);
    expect((await changeAccountPassword({}, data)).error).toMatch(/Could not change/);
  });

  it("signs out and redirects to login", async () => {
    const fake = fakeClient();
    clientMock.mockResolvedValue(fake.client as never);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    await expect(logOut()).rejects.toThrow("redirect:/login");
    expect(fake.signOut).toHaveBeenCalledOnce();
    vi.unstubAllEnvs();
  });
});
