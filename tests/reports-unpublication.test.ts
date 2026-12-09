import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/auth/admin", () => ({ getAdminAccess: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/data/public", () => ({ getPublicProjectBySlug: vi.fn() }));
vi.mock("@/lib/media/server", async () => {
  const actual = await vi.importActual<typeof import("@/lib/media/server")>("@/lib/media/server");
  return { ...actual, downloadAuthorizedMedia: vi.fn() };
});

import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminAccess } from "@/lib/auth/admin";
import { revalidatePath } from "next/cache";
import { getPublicProjectBySlug } from "@/lib/data/public";
import { downloadAuthorizedMedia, MediaAccessError } from "@/lib/media/server";
import { parseReport } from "@/lib/validation/report";
import { POST as report } from "../app/api/projects/[slug]/reports/route";
import { POST as unpublish } from "../app/api/admin/projects/[id]/unpublish/route";
import { POST as decide } from "../app/api/admin/reports/[id]/resolve/route";
import { GET as adminReports } from "../app/api/admin/reports/route";
import { GET as adminProjects } from "../app/api/admin/projects/route";
import { GET as projectDetail } from "../app/api/projects/[slug]/route";
import { GET as mediaAccess } from "../app/api/media/[id]/route";

const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const origin = "http://localhost";
const ctx = { params: Promise.resolve({ slug: "example-project", id }) };
const rpc = vi.fn();
const from = vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id }, error: null }) }) }) }));
const client = { rpc, from } as never;
const access = vi.mocked(getAdminAccess);

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`${origin}${path}`, { method: "POST",
    headers: { origin, "Content-Type": "application/json", "x-forwarded-for": "192.0.2.42", ...headers },
    body: JSON.stringify(body) });
}

describe("reports and unpublication", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-server-secret");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-public-key");
    vi.mocked(createClient).mockReturnValue(client);
    vi.mocked(createSupabaseServerClient).mockResolvedValue(client);
    access.mockReset(); rpc.mockReset(); from.mockClear(); vi.mocked(revalidatePath).mockClear();
  });

  it("rejects spam shaped reports before storage", async () => {
    expect((await report(post("/api/projects/example-project/reports", { reason: "spam" }, { origin: "https://attacker.example" }), ctx)).status).toBe(403);
    for (const body of [
      { reason: "other", details: "" }, { reason: "privacy", details: "short" },
      { reason: "spam", details: "x".repeat(2001) }, { reason: "unsafe", website: "bot" },
      { reason: "unknown" },
    ]) {
      expect(parseReport(body)).toHaveProperty("error");
      expect((await report(post("/api/projects/example-project/reports", body), ctx)).status).toBe(400);
    }
    expect(createClient).not.toHaveBeenCalled();
  });

  it("accepts a guest report and maps database rate limits without exposing identity", async () => {
    rpc.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { code: "P0003" } });
    const body = { reason: "privacy", details: "Please review this photo." };
    expect((await report(post("/api/projects/example-project/reports", body), ctx)).status).toBe(201);
    const throttled = await report(post("/api/projects/example-project/reports", body), ctx);
    expect(throttled.status).toBe(429);
    expect(throttled.headers.get("Retry-After")).toBe("3600");
    expect(rpc).toHaveBeenCalledWith("submit_guest_report", expect.objectContaining({
      target_project: id, report_reason: "privacy", report_details: body.details,
      request_rate_key: expect.stringMatching(/^[0-9a-f]{64}$/),
    }));
    expect(JSON.stringify(rpc.mock.calls)).not.toContain("192.0.2.42");
  });

  it("checks the admin role on both mutation endpoints and rejects weak reasons", async () => {
    access.mockResolvedValue({ kind: "guest", client });
    expect((await adminReports(new Request(`${origin}/api/admin/reports`))).status).toBe(401);
    expect((await adminProjects(new Request(`${origin}/api/admin/projects`))).status).toBe(401);
    expect((await unpublish(post(`/api/admin/projects/${id}/unpublish`, { reason: "Serious privacy problem" }), ctx)).status).toBe(401);
    expect((await decide(post(`/api/admin/reports/${id}/resolve`, { decision: "resolved" }), ctx)).status).toBe(401);
    access.mockResolvedValue({ kind: "forbidden", client });
    expect((await adminReports(new Request(`${origin}/api/admin/reports`))).status).toBe(403);
    expect((await adminProjects(new Request(`${origin}/api/admin/projects`))).status).toBe(403);
    expect((await unpublish(post(`/api/admin/projects/${id}/unpublish`, { reason: "Serious privacy problem" }), ctx)).status).toBe(403);
    expect((await decide(post(`/api/admin/reports/${id}/resolve`, { decision: "resolved" }), ctx)).status).toBe(403);
    access.mockResolvedValue({ kind: "admin", email: "", client });
    expect((await unpublish(post(`/api/admin/projects/${id}/unpublish`, { reason: "too short" }), ctx)).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("unpublishes with an audited RPC and invalidates public paths", async () => {
    access.mockResolvedValue({ kind: "admin", email: "", client }); rpc.mockResolvedValue({ error: null });
    const response = await unpublish(post(`/api/admin/projects/${id}/unpublish`, { reason: "Privacy concern confirmed" }), ctx);
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("unpublish_project", { target_project: id, unpublish_reason: "Privacy concern confirmed" });
    for (const path of ["/discover", "/categories", "/dashboard/saved", "/projects/[slug]"]) {
      expect(revalidatePath).toHaveBeenCalledWith(path, ...(path.includes("[slug]") ? ["page"] : []));
    }
    rpc.mockResolvedValue({ error: { code: "40001" } });
    expect((await unpublish(post(`/api/admin/projects/${id}/unpublish`, { reason: "Privacy concern confirmed" }), ctx)).status).toBe(409);
  });

  it("denies old public detail and media routes after their authorization lookup fails", async () => {
    vi.mocked(getPublicProjectBySlug).mockResolvedValue(null);
    expect((await projectDetail(new Request(`${origin}/api/projects/example-project`), ctx)).status).toBe(404);
    vi.mocked(downloadAuthorizedMedia).mockRejectedValue(new MediaAccessError("Media was not found.", 404));
    expect((await mediaAccess(new Request(`${origin}/api/media/${id}`), ctx)).status).toBe(404);
  });
});
