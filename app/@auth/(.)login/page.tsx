import { redirect } from "next/navigation";
import { AuthModal } from "@/components/auth/AuthModal";
import { EmailCodeAuth } from "@/components/auth/EmailCodeAuth";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { safeReturnPath } from "@/lib/auth/return-path";
import { googleSignInEnabled, LOGIN_ERROR_MESSAGES, loginErrorCode } from "@/lib/auth/google";

/** /login followed from inside the app: the same sign-in card, over the page that opened it. */
export default async function LoginModal({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const params = await searchParams;
  const next = safeReturnPath(params.next);
  if ((await getCurrentViewer()).signedIn) redirect(next);
  const errorCode = loginErrorCode(params.error);
  const initialError = errorCode ? { error: LOGIN_ERROR_MESSAGES[errorCode], adminPortal: errorCode === "admin" || undefined } : undefined;
  return <AuthModal><EmailCodeAuth variant="modal" next={next} google={googleSignInEnabled()} initialError={initialError} /></AuthModal>;
}
