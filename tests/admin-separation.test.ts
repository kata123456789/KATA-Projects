import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => undefined) }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/supabase/admin-session", () => ({ createAdminSessionClient: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
}));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminSessionClient } from "@/lib/supabase/admin-session";
import { adminLogIn } from "../app/actions/admin-auth";
import { verifyEmailCode } from "../app/actions/auth";
import { getCurrentViewer } from "../lib/auth/viewer";
import { adminLoginHref, safeAdminReturnPath } from "../lib/auth/return-path";
import { hidesSiteChrome } from "../components/layout/HideOnAuthRoutes";
import { adminSessionCookieOptions } from "../lib/supabase/admin-cookie";

const studentClient = vi.mocked(createSupabaseServerClient);
const adminClient = vi.mocked(createAdminSessionClient);
const userId = "11111111-1111-4111-8111-111111111111";

function sessionClient(profile: { role: string; account_status: string } | null) {
  const signOut = vi.fn(async () => ({ error: null }));
  const query = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => ({ data: profile, error: null })) };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  const client = {
    auth: {
      signInWithPassword: vi.fn(async () => ({ data: { user: { id: userId } }, error: null })),
      verifyOtp: vi.fn(async () => ({ data: { user: { id: userId } }, error: null })),
      getClaims: vi.fn(async () => ({ data: { claims: { sub: userId } }, error: null })),
      signOut,
    },
    from: vi.fn(() => query),
  };
  return { client: client as never, signOut };
}

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

beforeEach(() => {
  studentClient.mockReset();
  adminClient.mockReset();
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable";
});

describe("admin portal sign-in", () => {
  it("admits an active admin into the admin session only and returns inside /admin", async () => {
    const admin = sessionClient({ role: "admin", account_status: "active" });
    adminClient.mockResolvedValue(admin.client);
    await expect(adminLogIn({}, form({ email: "Admin@Example.org", password: "secret-pass", next: "/admin/reports" })))
      .rejects.toThrow("redirect:/admin/reports");
    expect(admin.signOut).not.toHaveBeenCalled();
    expect(studentClient).not.toHaveBeenCalled();
  });

  it("refuses a student account, ends that admin-cookie session, and does not disclose the role", async () => {
    const student = sessionClient({ role: "student", account_status: "active" });
    adminClient.mockResolvedValue(student.client);
    const result = await adminLogIn({}, form({ email: "student@example.org", password: "secret-pass" }));
    expect(result.error).toBe("Could not sign in. Check your details, then try again.");
    expect(student.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("refuses a suspended admin", async () => {
    const admin = sessionClient({ role: "admin", account_status: "suspended" });
    adminClient.mockResolvedValue(admin.client);
    expect((await adminLogIn({}, form({ email: "a@example.org", password: "x" }))).error).toMatch(/Could not sign in/);
    expect(admin.signOut).toHaveBeenCalled();
  });

  it("never returns an admin to a student or external path", async () => {
    const admin = sessionClient({ role: "admin", account_status: "active" });
    adminClient.mockResolvedValue(admin.client);
    await expect(adminLogIn({}, form({ email: "a@example.org", password: "x", next: "/dashboard" })))
      .rejects.toThrow("redirect:/admin/reviews");
  });
});

describe("student sign-in", () => {
  it("rejects administrator accounts and points them to the admin portal", async () => {
    const admin = sessionClient({ role: "admin", account_status: "active" });
    studentClient.mockResolvedValue(admin.client);
    const result = await verifyEmailCode({}, form({ email: "admin@example.org", code: "123456", next: "/dashboard" }));
    expect(result).toMatchObject({ adminPortal: true });
    expect(admin.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("still signs students in", async () => {
    const student = sessionClient({ role: "student", account_status: "active" });
    studentClient.mockResolvedValue(student.client);
    await expect(verifyEmailCode({}, form({ email: "s@example.org", code: "123456", next: "/dashboard" })))
      .rejects.toThrow("redirect:/dashboard");
    expect(student.signOut).not.toHaveBeenCalled();
  });
});

describe("student viewer", () => {
  it("treats an admin account in the student cookie as a guest", async () => {
    studentClient.mockResolvedValue(sessionClient({ role: "admin", account_status: "active" }).client);
    expect(await getCurrentViewer()).toEqual({ signedIn: false });
  });

  it("recognises an active student", async () => {
    studentClient.mockResolvedValue(sessionClient({ role: "student", account_status: "active" }).client);
    expect(await getCurrentViewer()).toEqual({ signedIn: true, account: { displayName: "", email: "" } });
  });
});

describe("admin routing helpers", () => {
  it("keeps admin return paths inside the portal", () => {
    expect(safeAdminReturnPath("/admin/reviews/abc?x=1")).toBe("/admin/reviews/abc?x=1");
    for (const value of ["/dashboard", "/admin/login", "/admin/login?next=/admin/reports", "//evil.example", "https://evil.example/admin/x", "/administrator", null]) {
      expect(safeAdminReturnPath(value)).toBe("/admin/reviews");
    }
    expect(adminLoginHref("/admin/categories")).toBe("/admin/login?next=%2Fadmin%2Fcategories");
  });

  it("hides the public header and footer across the admin portal", () => {
    expect(hidesSiteChrome("/admin/reviews")).toBe(true);
    expect(hidesSiteChrome("/admin/login")).toBe(true);
    expect(hidesSiteChrome("/administrator")).toBe(false);
    expect(hidesSiteChrome("/discover")).toBe(false);
  });

  it("uses a separate, HTTP-only, same-site admin cookie", () => {
    const options = adminSessionCookieOptions();
    expect(options.name).toBe("zsa-admin-auth");
    expect(options.name.startsWith("sb-")).toBe(false);
    expect(options).toMatchObject({ httpOnly: true, sameSite: "strict", path: "/" });
  });
});
