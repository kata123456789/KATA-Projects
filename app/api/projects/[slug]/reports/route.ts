import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSameOriginRequest } from "@/lib/media/origin";
import { isValidProjectSlug } from "@/lib/data/public-input";
import { parseReport } from "@/lib/validation/report";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };
type Params = { params: Promise<{ slug: string }> };

export async function POST(request: Request, { params }: Params) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin reports are not allowed." }, { status: 403, headers });
  const { slug } = await params;
  if (!isValidProjectSlug(slug)) return Response.json({ error: "Project not found." }, { status: 404, headers });
  if (!request.headers.get("content-type")?.startsWith("application/json") || Number(request.headers.get("content-length") ?? 0) > 8000) {
    return Response.json({ error: "Enter valid report details." }, { status: 400, headers });
  }
  let raw: unknown;
  try {
    const body = await request.text();
    if (body.length > 8000) throw new Error("Too long");
    raw = JSON.parse(body);
  } catch { return Response.json({ error: "Enter valid report details." }, { status: 400, headers }); }
  const parsed = parseReport(raw);
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400, headers });

  // The deployment proxy must overwrite this header. Invalid/missing values use
  // one shared bucket and therefore fail closed rather than disabling limits.
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const ip = isIP(address) ? address : "unknown";
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return Response.json({ error: "Reporting is temporarily unavailable." }, { status: 503, headers });
  const rateKey = createHmac("sha256", secret).update(ip).digest("hex");
  const publicClient = await createSupabaseServerClient();
  const { data: project, error: projectError } = await publicClient.from("public_project_content")
    .select("id").eq("slug", slug).maybeSingle();
  if (projectError) return Response.json({ error: "Reporting is temporarily unavailable." }, { status: 503, headers });
  if (!project) return Response.json({ error: "Project not found." }, { status: 404, headers });
  const client = createClient(getSupabasePublicConfig().url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.rpc("submit_guest_report", {
    target_project: project.id, report_reason: parsed.reason,
    report_details: parsed.details, request_rate_key: rateKey,
  });
  if (error?.code === "P0003") return Response.json({ error: "Too many reports. Please try again later." }, { status: 429, headers: { ...headers, "Retry-After": "3600" } });
  if (error?.code === "P0002") return Response.json({ error: "Project not found." }, { status: 404, headers });
  if (error) return Response.json({ error: "Report could not be submitted. Please try again." }, { status: 503, headers });
  return Response.json({ ok: true, message: "Report received for administrator review." }, { status: 201, headers });
}
