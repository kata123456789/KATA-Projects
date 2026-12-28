import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/auth/admin", () => ({ getAdminAccess: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createClient } from "@supabase/supabase-js";
import { getAdminAccess } from "@/lib/auth/admin";
import { revalidatePath } from "next/cache";
import { parseContactMessage } from "@/lib/validation/contact";
import { POST as contact } from "../app/api/contact/route";
import { PATCH as setStatus, DELETE as remove } from "../app/api/admin/messages/[id]/route";

const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const origin = "http://localhost";
const rpc = vi.fn();
const client = { rpc } as never;
const access = vi.mocked(getAdminAccess);
const valid = { name: "  Tendai   Moyo ", email: " Tendai@Example.org ", topic: "general", message: "I would like to know how projects are reviewed." };

function request(path: string, method: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Request(`${origin}${path}`, { method,
    headers: { origin, "Content-Type": "application/json", "x-forwarded-for": "192.0.2.42", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body) });
}
const ctx = { params: Promise.resolve({ id }) };

describe("contact validation", () => {
  it("normalises a valid message", () => {
    expect(parseContactMessage(valid)).toEqual({ name: "Tendai Moyo", email: "tendai@example.org", topic: "general", message: valid.message });
  });

  it("reports each invalid field", () => {
    const result = parseContactMessage({ name: "", email: "not-an-email", topic: "sales", message: "too short" });
    expect(result).toHaveProperty("fields");
    expect(Object.keys((result as { fields: object }).fields).sort()).toEqual(["email", "message", "name", "topic"]);
    expect(parseContactMessage({ ...valid, message: "x".repeat(5001) })).toHaveProperty("fields.message");
    expect(parseContactMessage({ ...valid, name: "x".repeat(101) })).toHaveProperty("fields.name");
    expect(parseContactMessage([valid])).toHaveProperty("error");
  });

  it("rejects the honeypot", () => {
    expect(parseContactMessage({ ...valid, website: "spam.example" })).toHaveProperty("error");
  });
});

describe("POST /api/contact", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-server-secret");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-public-key");
    vi.mocked(createClient).mockReset().mockReturnValue(client);
    rpc.mockReset();
  });

  it("rejects cross-origin, malformed and invalid messages before storage", async () => {
    expect((await contact(request("/api/contact", "POST", valid, { origin: "https://attacker.example" }))).status).toBe(403);
    expect((await contact(request("/api/contact", "POST", valid, { "Content-Type": "text/plain" }))).status).toBe(400);
    const invalid = await contact(request("/api/contact", "POST", { ...valid, email: "nope" }));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toHaveProperty("fields.email");
    expect((await contact(request("/api/contact", "POST", { ...valid, website: "x" }))).status).toBe(400);
    expect(createClient).not.toHaveBeenCalled();
  });

  it("stores a valid message with a hashed rate key and maps the rate limit", async () => {
    rpc.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { code: "P0003" } });
    expect((await contact(request("/api/contact", "POST", valid))).status).toBe(201);
    expect(rpc).toHaveBeenCalledWith("submit_contact_message", {
      contact_name: "Tendai Moyo", contact_email: "tendai@example.org", message_topic: "general",
      contact_body: valid.message, request_rate_key: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
    expect(JSON.stringify(rpc.mock.calls)).not.toContain("192.0.2.42");
    const throttled = await contact(request("/api/contact", "POST", valid));
    expect(throttled.status).toBe(429);
    expect(throttled.headers.get("Retry-After")).toBe("3600");
  });

  it("fails closed without the server secret and hides database errors", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    expect((await contact(request("/api/contact", "POST", valid))).status).toBe(503);
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-server-secret");
    rpc.mockResolvedValueOnce({ error: { code: "XX000", message: "internal detail" } });
    const failed = await contact(request("/api/contact", "POST", valid));
    expect(failed.status).toBe(503);
    expect(JSON.stringify(await failed.json())).not.toContain("internal detail");
  });
});

describe("admin message actions", () => {
  beforeEach(() => { access.mockReset(); rpc.mockReset(); vi.mocked(revalidatePath).mockClear(); });

  it("requires an administrator session", async () => {
    access.mockResolvedValueOnce({ kind: "guest", client } as never);
    expect((await setStatus(request(`/api/admin/messages/${id}`, "PATCH", { status: "handled" }), ctx)).status).toBe(401);
    access.mockResolvedValueOnce({ kind: "forbidden", client } as never);
    expect((await remove(request(`/api/admin/messages/${id}`, "DELETE"), ctx)).status).toBe(403);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("updates status and deletes through the audited routines", async () => {
    access.mockResolvedValue({ kind: "admin", client, email: "admin@example.invalid" } as never);
    rpc.mockResolvedValue({ error: null });
    expect((await setStatus(request(`/api/admin/messages/${id}`, "PATCH", { status: "spam" }), ctx)).status).toBe(400);
    expect((await setStatus(request(`/api/admin/messages/${id}`, "PATCH", { status: "handled" }), ctx)).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("set_contact_message_status", { target_message: id, new_status: "handled" });
    expect((await remove(request(`/api/admin/messages/${id}`, "DELETE"), ctx)).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("delete_contact_message", { target_message: id });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/messages");
    rpc.mockResolvedValueOnce({ error: { code: "40001" } });
    expect((await setStatus(request(`/api/admin/messages/${id}`, "PATCH", { status: "handled" }), ctx)).status).toBe(409);
    rpc.mockResolvedValueOnce({ error: { code: "P0002" } });
    expect((await remove(request(`/api/admin/messages/${id}`, "DELETE"), ctx)).status).toBe(404);
    expect((await remove(request("/api/admin/messages/not-a-uuid", "DELETE"), { params: Promise.resolve({ id: "not-a-uuid" }) })).status).toBe(404);
    expect((await remove(request(`/api/admin/messages/${id}`, "DELETE", undefined, { origin: "https://attacker.example" }), ctx)).status).toBe(403);
  });
});
