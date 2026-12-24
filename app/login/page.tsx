import { redirect } from "next/navigation";
import { EmailCodeAuth } from "@/components/auth/EmailCodeAuth";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { safeReturnPath } from "@/lib/auth/return-path";
import { googleSignInEnabled, LOGIN_ERROR_MESSAGES, loginErrorCode } from "@/lib/auth/google";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const params = await searchParams;
  const next = safeReturnPath(params.next);
  if ((await getCurrentViewer()).signedIn) redirect(next);
  const errorCode = loginErrorCode(params.error);
  const initialError = errorCode ? { error: LOGIN_ERROR_MESSAGES[errorCode], adminPortal: errorCode === "admin" || undefined } : undefined;
  return <EmailCodeAuth next={next} google={googleSignInEnabled()} initialError={initialError} />;
}
