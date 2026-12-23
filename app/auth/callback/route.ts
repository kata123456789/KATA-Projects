import { NextResponse, type NextRequest } from "next/server";
import { safeReturnPath } from "@/lib/auth/return-path";
import type { LoginErrorCode } from "@/lib/auth/google";
import { admitStudentSession } from "@/lib/auth/student-gate";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const token_hash = params.get("token_hash");
  const type = params.get("type");
  const next = safeReturnPath(params.get("next"));

  // Google OAuth return. Provider errors and cancellations arrive without a code.
  if (params.get("flow") === "oauth") {
    const failed = (reason: LoginErrorCode) =>
      NextResponse.redirect(new URL(`/login?error=${reason}&next=${encodeURIComponent(next)}`, request.url));
    if (!code) return failed("google");
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) return failed("google");
    const refusal = await admitStudentSession(supabase, data.user.id);
    if (refusal) return failed(refusal);
    return NextResponse.redirect(new URL(next, request.url));
  }

  if (token_hash && (type === "email" || type === "recovery")) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error) return NextResponse.redirect(new URL(type === "recovery" ? "/reset-password" : next, request.url));
  }
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.redirect(new URL("/reset-password?error=invalid", request.url));
}
