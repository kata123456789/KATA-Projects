import { redirect } from "next/navigation";
import { AuthModal } from "@/components/auth/AuthModal";
import { EmailCodeAuth } from "@/components/auth/EmailCodeAuth";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { safeReturnPath } from "@/lib/auth/return-path";
import { googleSignInEnabled } from "@/lib/auth/google";

/** /signup followed from inside the app: the same sign-in card, over the page that opened it. */
export default async function SignupModal({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeReturnPath((await searchParams).next);
  if ((await getCurrentViewer()).signedIn) redirect(next);
  return <AuthModal><EmailCodeAuth variant="modal" next={next} google={googleSignInEnabled()} /></AuthModal>;
}
