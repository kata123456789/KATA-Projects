import { getActivePublicCategories } from "@/lib/data/public";

export async function GET() {
  try {
    return Response.json({ items: await getActivePublicCategories() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Categories are temporarily unavailable." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
