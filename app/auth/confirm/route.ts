import { NextResponse, type NextRequest } from "next/server";
import { safeReturnPath } from "@/lib/auth/return-path";
import { admitStudentSession } from "@/lib/auth/student-gate";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const token_hash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (token_hash && (type === "email" || type === "recovery")) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error && type === "recovery") return NextResponse.redirect(new URL("/reset-password", request.url));
    if (!error && data.user) {
      // Emailed sign-in links pass the same student gate as codes, Google and the callback.
      const refusal = await admitStudentSession(supabase, data.user.id);
      return NextResponse.redirect(new URL(refusal ? `/login?error=${refusal}` : safeReturnPath(request.nextUrl.searchParams.get("next")), request.url));
    }
    if (type === "email") return NextResponse.redirect(new URL("/login?error=link", request.url));
  }
  return NextResponse.redirect(new URL("/reset-password?error=invalid", request.url));
}
