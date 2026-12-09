import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/admin", () => ({ getAdminAccess: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  redirect: (path: string) => { throw new Error(`redirect:${path}`); },
  notFound: () => { throw new Error("not-found"); },
}));

import { getAdminAccess } from "@/lib/auth/admin";
import { revalidatePath } from "next/cache";
import AdminCategoriesPage from "../app/admin/categories/page";
import { POST } from "../app/api/admin/categories/route";
import { parseCategoryInput } from "@/lib/validation/category";

const access = vi.mocked(getAdminAccess);
const categoryId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const row = { id: categoryId, name: "Engineering", slug: "engineering", description: "Build and test designs.",
  display_order: 50, is_active: true, project_count: 3 };
const rpc = vi.fn();
const client = { rpc } as never;

function request(body: unknown) {
  return new Request("http://localhost/api/admin/categories", {
    method: "POST", headers: { "Content-Type": "application/json", origin: "http://localhost" },
    body: JSON.stringify(body),
  });
}

describe("admin category management", () => {
  beforeEach(() => { access.mockReset(); rpc.mockReset(); vi.mocked(revalidatePath).mockClear(); });

  it("denies guests and students before reading or changing categories", async () => {
    access.mockResolvedValue({ kind: "guest", client });
    await expect(AdminCategoriesPage()).rejects.toThrow("redirect:/admin/login?next=/admin/categories");
    expect((await POST(request({}))).status).toBe(401);
    access.mockResolvedValue({ kind: "forbidden", client });
    await expect(AdminCategoriesPage()).rejects.toThrow("not-found");
    expect((await POST(request({}))).status).toBe(403);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("renders published count, slug, order, status, actions and mobile row rules", async () => {
    rpc.mockResolvedValue({ data: [row], error: null });
    access.mockResolvedValue({ kind: "admin", email: "", client });
    const html = renderToStaticMarkup(await AdminCategoriesPage());
    for (const value of ["Engineering", "Build and test designs.", "engineering", "50", "3 projects", "Active", "Edit", "Deactivate", "Add category"]) {
      expect(html).toContain(value);
    }
    const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    const mobile = css.slice(css.indexOf("@media (max-width: 700px)"), css.indexOf("@media (max-width: 700px)") + 550);
    expect(mobile).toContain(".admin-category-row { align-items: stretch; flex-direction: column;");
    expect(mobile).toContain(".admin-category-form-grid { grid-template-columns: 1fr;");
  });

  it("validates stable slug and order before calling the RPC", async () => {
    expect(parseCategoryInput({ id: null, name: " Biology ", slug: "Biology", description: null, displayOrder: 0, isActive: true })).toHaveProperty("error");
    expect(parseCategoryInput({ id: null, name: "Biology", slug: "biology", description: null, displayOrder: 2.5, isActive: true })).toHaveProperty("error");
    access.mockResolvedValue({ kind: "admin", email: "", client });
    expect((await POST(request({ id: null, name: "Biology", slug: "Bad Slug", displayOrder: 1, isActive: true }))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("maps uniqueness conflicts and revalidates public browsing after success", async () => {
    access.mockResolvedValue({ kind: "admin", email: "", client });
    const input = { id: categoryId, name: "Engineering", slug: "engineering", description: "Updated", displayOrder: 5, isActive: false };
    rpc.mockResolvedValueOnce({ data: null, error: { code: "23505" } })
      .mockResolvedValueOnce({ data: categoryId, error: null });
    const conflict = await POST(request(input));
    expect(conflict.status).toBe(409);
    expect((await conflict.json()).error).toMatch(/name or slug/);
    const result = await POST(request(input));
    expect(result.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("manage_category", expect.objectContaining({
      target_id: categoryId, requested_slug: "engineering", requested_active: false,
    }));
    expect(revalidatePath).toHaveBeenCalledWith("/categories");
    expect(revalidatePath).toHaveBeenCalledWith("/categories/[slug]", "page");
  });
});
