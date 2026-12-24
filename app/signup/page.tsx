import { redirect } from "next/navigation";
import { EmailCodeAuth } from "@/components/auth/EmailCodeAuth";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { safeReturnPath } from "@/lib/auth/return-path";
import { googleSignInEnabled } from "@/lib/auth/google";

/** Sign-up and log-in are one passwordless flow: an unknown email becomes a new student account. */
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeReturnPath((await searchParams).next);
  if ((await getCurrentViewer()).signedIn) redirect(next);
  return <EmailCodeAuth next={next} google={googleSignInEnabled()} />;
}
