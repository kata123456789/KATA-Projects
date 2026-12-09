import { revalidatePath } from "next/cache";
import { forgetPublicMediaCache } from "@/lib/media/server";
import { getAdminAccess } from "@/lib/auth/admin";
import { isSameOriginRequest } from "@/lib/media/origin";
import { parseCategoryInput } from "@/lib/validation/category";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin category changes are not allowed." }, { status: 403, headers });
  const access = await getAdminAccess();
  if (access.kind === "guest") return Response.json({ error: "Sign in to manage categories." }, { status: 401, headers });
  if (access.kind !== "admin") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
  let raw: unknown;
  try { raw = await request.json(); } catch { return Response.json({ error: "Enter valid category details." }, { status: 400, headers }); }
  const parsed = parseCategoryInput(raw);
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400, headers });
  const input = parsed.value;
  const { data, error } = await access.client.rpc("manage_category", {
    target_id: input.id, requested_name: input.name, requested_slug: input.slug,
    requested_description: input.description, requested_display_order: input.displayOrder,
    requested_active: input.isActive,
  });
  if (error) {
    if (error.code === "23505") return Response.json({ error: "A category with that name or slug already exists." }, { status: 409, headers });
    if (error.code === "P0002") return Response.json({ error: "Category was not found. Refresh the list." }, { status: 404, headers });
    if (error.code === "22023" || error.code === "23514") return Response.json({ error: "Category details are invalid or its slug changed. Refresh and try again." }, { status: 400, headers });
    if (error.code === "42501") return Response.json({ error: "Administrator access required." }, { status: 403, headers });
    return Response.json({ error: "Category could not be saved. Try again." }, { status: 500, headers });
  }
  // A deactivated category hides its projects (and their media) from the public archive.
  forgetPublicMediaCache();
  revalidatePath("/admin/categories");
  revalidatePath("/categories");
  revalidatePath("/categories/[slug]", "page");
  revalidatePath("/discover");
  revalidatePath("/");
  revalidatePath("/projects/[slug]", "page");
  revalidatePath("/dashboard/projects/[id]/edit", "page");
  return Response.json({ ok: true, id: data }, { headers });
}
