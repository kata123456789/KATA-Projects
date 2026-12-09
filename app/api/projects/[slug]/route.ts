import { getPublicProjectBySlug } from "@/lib/data/public";

type Context = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const project = await getPublicProjectBySlug((await params).slug);
    if (!project) return Response.json({ error: "Project was not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
    return Response.json(project, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Project is temporarily unavailable." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
