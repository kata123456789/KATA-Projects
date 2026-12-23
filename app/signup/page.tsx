import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { safeReturnPath } from "@/lib/auth/return-path";
import { googleSignInEnabled } from "@/lib/auth/google";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeReturnPath((await searchParams).next);
  if ((await getCurrentViewer()).signedIn) redirect(next);
  return <AuthForm mode="signup" next={next} google={googleSignInEnabled()} />;
}
