/**
 * Google sign-in is shown only once the Google provider is configured in Supabase
 * (see docs/AUTH_SETUP.md). Server-only flag: the button never renders dead.
 */
export function googleSignInEnabled(): boolean {
  return process.env.GOOGLE_SIGN_IN_ENABLED === "true";
}

/** Error codes the OAuth callback sends back to /login, mapped to user-facing copy. */
export const LOGIN_ERROR_MESSAGES = {
  google: "Google sign-in didn’t complete. Please try again, or use your email and password.",
  unavailable: "This account is unavailable. Contact the archive team if you need help.",
  admin: "Administrator accounts sign in through the admin portal.",
} as const;

export type LoginErrorCode = keyof typeof LOGIN_ERROR_MESSAGES;

export function loginErrorCode(value: unknown): LoginErrorCode | null {
  return typeof value === "string" && Object.hasOwn(LOGIN_ERROR_MESSAGES, value) ? (value as LoginErrorCode) : null;
}
