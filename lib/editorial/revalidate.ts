import "server-only";
import { revalidatePath } from "next/cache";
import type { EditorialKind } from "@/lib/validation/editorial";

export function revalidateEditorial(kind: EditorialKind) {
  const base = kind === "opportunity" ? "opportunities" : "blog";
  revalidatePath("/");
  revalidatePath(`/${base}`);
  revalidatePath(`/${base}/[slug]`, "page");
  revalidatePath(`/admin/${base}`);
  revalidatePath(`/admin/${base}/[id]`, "page");
}
