export type CategoryInput = {
  id: string | null;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseCategoryInput(raw: unknown): { value: CategoryInput } | { error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { error: "Enter valid category details." };
  const data = raw as Record<string, unknown>;
  const id = data.id === null ? null : data.id;
  if (id !== null && (typeof id !== "string" || !uuid.test(id))) return { error: "Category was not found." };
  if (typeof data.name !== "string" || !data.name.trim() || data.name.trim().length > 80) {
    return { error: "Name must be 1–80 characters." };
  }
  if (typeof data.slug !== "string" || data.slug.length > 100 || !slug.test(data.slug)) {
    return { error: "Slug must use lowercase letters, numbers and single hyphens." };
  }
  if (data.description !== null && data.description !== undefined && typeof data.description !== "string") {
    return { error: "Description must be text." };
  }
  const description = typeof data.description === "string" ? data.description.trim() : "";
  if (description.length > 500) return { error: "Description must be 500 characters or fewer." };
  if (!Number.isInteger(data.displayOrder) || (data.displayOrder as number) < 0 || (data.displayOrder as number) > 32767) {
    return { error: "Display order must be a whole number from 0 to 32767." };
  }
  if (typeof data.isActive !== "boolean") return { error: "Choose an active status." };
  if (id === null && !data.isActive) return { error: "New categories must start active." };
  return { value: { id, name: data.name.trim(), slug: data.slug,
    description: description || null, displayOrder: data.displayOrder as number, isActive: data.isActive } };
}
