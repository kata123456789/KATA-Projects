import { NextResponse } from "next/server";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getPublicProjects } from "@/lib/data/public";
import { parsePublicProjectFilters } from "@/lib/data/public-input";
import { getSavedIdsAmong } from "@/lib/data/saved";

export async function GET(request: Request) {
  try {
    const filters = parsePublicProjectFilters(new URL(request.url).searchParams);
    const [projects, viewer] = await Promise.all([getPublicProjects(filters), getCurrentViewer()]);
    const savedIds = viewer.signedIn ? await getSavedIdsAmong(projects.items.map(project => project.id)) : [];
    return NextResponse.json({ ...projects, savedIds }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load projects." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
