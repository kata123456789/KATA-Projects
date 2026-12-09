import { NextResponse } from "next/server";
import { getAdminAccess } from "@/lib/auth/admin";
import { getReviewQueue, parseReviewPage } from "@/lib/data/admin-reviews";

export async function GET(request: Request) {
  const access = await getAdminAccess();
  if (access.kind === "guest") return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  if (access.kind === "forbidden") return NextResponse.json({ error: "Administrator access required." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  try {
    const page = parseReviewPage(new URL(request.url).searchParams.get("page"));
    return NextResponse.json(await getReviewQueue(access.client, page), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load the review queue." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
