import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { isSameOriginRequest } from "@/lib/media/origin";
import { parseContactMessage } from "@/lib/validation/contact";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };
const MAX_BODY = 16000;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Cross-origin messages are not allowed." }, { status: 403, headers });
  if (!request.headers.get("content-type")?.startsWith("application/json") || Number(request.headers.get("content-length") ?? 0) > MAX_BODY) {
    return Response.json({ error: "Enter a valid message." }, { status: 400, headers });
  }
  let raw: unknown;
  try {
    const body = await request.text();
    if (body.length > MAX_BODY) throw new Error("Too long");
    raw = JSON.parse(body);
  } catch { return Response.json({ error: "Enter a valid message." }, { status: 400, headers }); }
  const parsed = parseContactMessage(raw);
  if ("error" in parsed) return Response.json({ error: parsed.error, fields: parsed.fields }, { status: 400, headers });

  // The deployment proxy must overwrite this header. Invalid/missing values share
  // one bucket, so limits fail closed rather than switching off.
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const ip = isIP(address) ? address : "unknown";
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return Response.json({ error: "Messages can't be sent right now. Please try again later." }, { status: 503, headers });
  const rateKey = createHmac("sha256", secret).update(`contact:${ip}`).digest("hex");
  const client = createClient(getSupabasePublicConfig().url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.rpc("submit_contact_message", {
    contact_name: parsed.name, contact_email: parsed.email, message_topic: parsed.topic,
    contact_body: parsed.message, request_rate_key: rateKey,
  });
  if (error?.code === "P0003") {
    return Response.json({ error: "You've sent several messages recently. Please wait an hour and try again." }, { status: 429, headers: { ...headers, "Retry-After": "3600" } });
  }
  if (error?.code === "22023") return Response.json({ error: "Check the highlighted fields and try again.", fields: {} }, { status: 400, headers });
  if (error) return Response.json({ error: "Your message couldn't be sent. Please try again." }, { status: 503, headers });
  return Response.json({ ok: true }, { status: 201, headers });
}
