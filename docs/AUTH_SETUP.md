# Auth setup and verification

Students sign in passwordlessly (see "Passwordless student sign-in" below); administrators use Supabase email/password Auth. Both use with cookie sessions refreshed by Next.js `proxy.ts`. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are the only browser-visible credentials. Set `APP_URL` to the app origin for email links. Never add a service-role or secret key to a `NEXT_PUBLIC_` variable.

`APP_URL` is required whenever the app runs with `next start`, including on localhost. For the default local port, set `APP_URL=http://localhost:3000` in ignored `.env.local` and restart the server after changing it. Without this value, signup stops before contacting Supabase and the form shows a generic creation error. Deployments must set their own HTTPS origin and matching Auth redirect allow list.

In Supabase **Authentication → URL Configuration**, set the Site URL to the app origin and allow `APP_URL/auth/callback**` for both local development and each deployment origin. Enable email/password signups in **Authentication → Providers → Email**. If **Confirm email** is enabled, keep it enabled; the app handles a confirmed session without extra onboarding fields. Configure reliable SMTP for real delivery before release. Admins must be promoted only through a privileged process; the `auth.users` trigger inserts a `profiles` row with default `student`, and RLS prevents self-promotion.

Ready-made branded templates for both emails are in `docs/email-templates/`. For server-side email links with PKCE, configure the **Confirm signup** template link as:

```html
<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Confirm email</a>
```

Configure the **Reset password** template link as:

```html
<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery">Reset password</a>
```

The app always supplies a `RedirectTo` URL with a `next` query parameter. `/auth/callback` verifies the token hash, sets the session cookie and then uses a validated internal path. A recovery token always goes to `/reset-password`. `/auth/confirm` also accepts the standard token-hash pattern if a static Site URL template is preferred. Expired or invalid links show a new-reset-link action. If confirmation is disabled, signup immediately establishes a student session.

For a local test, set `.env.local`, run `npm run dev`, and exercise signup, login, logout, reset, refresh/session persistence, guest redirects for `/dashboard`, `/settings`, and `/admin/reviews`, and a student request to `/admin/reviews`. Use a disposable account in a designated test project. Test the email template against a real mailbox or local mail catcher before claiming the confirmation and reset email flows verified. The local `supabase/config.toml` setting does not automatically change a hosted project's Auth settings.

Related guidance: [Supabase SSR clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [email and password Auth](https://supabase.com/docs/guides/auth/passwords), [Next.js proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy).

## Separate administrator portal (30 November 2026)

Administrators and students use separate sign-in pages, sessions and interfaces:

- **Students** sign in at `/login`. Their session uses the default Supabase cookie (`sb-<project-ref>-auth-token`). An administrator account entering valid credentials here is signed straight back out and told to use the admin portal.
- **Administrators** sign in at `/admin/login`. Their session uses a separate cookie, `zsa-admin-auth` (HTTP-only, `SameSite=Strict`, `Secure` in production). Non-admin credentials are signed out of that cookie and receive a generic error. Signing out of one portal does not end the other session.
- `/admin/*` pages and `/api/admin/*` routes authenticate only from the admin cookie and still re-read `profiles.role/account_status` on every request; RLS remains the final authority. `/api/media/[id]` reads accept an admin session (for review inspection) or a student session; media uploads and deletes accept the student session only.
- The admin portal has its own shell (`components/admin/AdminShell.tsx`) and never shows the public header, Publish button, dashboard, bookmarks, or settings. The public site never links to the admin portal.
- Migration `20261130090000_student_only_writes.sql` makes project, revision, and bookmark writes require an active `student` profile, so an admin token cannot act as a student through the Data API. Run `tests/admin-separation-permissions.sql` against a disposable database after applying it.
- Administrators reset a forgotten password through the shared `/forgot-password` flow, then sign in again at `/admin/login`.
- Promotion to admin remains a privileged manual process; there is no admin signup.

## Google sign-in for students (24 December 2026)

Owner-approved. Students can choose **Continue with Google** on `/login` or **Sign up with Google** on `/signup`. Administrators still sign in only with email and password at `/admin/login`; there is no Google button there.

**How it works.** The `signInWithGoogle` server action (`app/actions/auth.ts`) starts Supabase OAuth with PKCE; the code verifier is kept in the student cookie jar. Google returns to Supabase, which redirects to `APP_URL/auth/callback?flow=oauth&next=…`. The callback exchanges the code, then runs `admitStudentSession` (`lib/auth/student-gate.ts`), the same gate the password login uses: inactive accounts are signed out, admin accounts are signed out of the student cookie (local scope) and sent back to `/login` with a link to the admin portal. Cancelled or failed attempts return to `/login` with a generic message. New Google users get a `student` profile from the existing `auth.users` trigger; Google metadata never sets a role. If a Google email matches an existing confirmed email/password account, Supabase links the identity to that account.

Students have no archive password (see below). Their display name starts empty, as for email signups.

**Setup (per Supabase project):**

1. In Google Cloud Console → **APIs & Services → OAuth consent screen**, configure an External app named *The Ambition Archive*, with the privacy and terms URLs and scopes `openid`, `email`, `profile`. Publish it before launch (testing mode limits sign-in to listed test users).
2. **Credentials → Create OAuth client ID → Web application.** Authorized JavaScript origins: each app origin (e.g. `http://localhost:3000`, the production origin). Authorized redirect URI: the Supabase callback shown in step 3, `https://<project-ref>.supabase.co/auth/v1/callback`.
3. In Supabase → **Authentication → Sign In / Providers → Google**, enable the provider and paste the client ID and secret. The secret lives only in Supabase (and, for the local CLI stack, in an ignored env file as `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`); never in this repository or a `NEXT_PUBLIC_` variable.
4. Keep `APP_URL/auth/callback**` in **URL Configuration → Redirect URLs** (already required for email links).
5. Set `GOOGLE_SIGN_IN_ENABLED=true` in the app environment (`.env.local`, Vercel project settings) and restart or redeploy. While it is unset or `false`, the button is hidden and the action refuses to start OAuth.

For the local Supabase CLI stack, export `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`, set `enabled = true` under `[auth.external.google]` in `supabase/config.toml`, add `http://127.0.0.1:54321/auth/v1/callback` as a redirect URI on the Google client, and restart Supabase.

**Verify** with a disposable Google account: new signup lands on `/dashboard` as a student; `next` is preserved (e.g. from a Save project prompt); cancelling on Google's screen returns to `/login` with the error; signing in with Google using an admin account's email is refused with the admin-portal link; a suspended account is refused.

## Passwordless student sign-in (24 December 2026)

Owner-approved; replaces student email/password signup and login. `/login` and `/signup` render the same card (`components/auth/EmailCodeAuth.tsx`): **Log in or sign up** → email → **Check your email** → code. An unknown address becomes a new student account; the reply never says whether the address already existed.

**How it works.** `requestEmailCode` calls `signInWithOtp({ shouldCreateUser: true, emailRedirectTo: APP_URL/auth/callback?flow=email&next=… })`. The email carries a one-time code and a link. `verifyEmailCode` calls `verifyOtp({ email, token, type: "email" })`. The link goes to `/auth/callback?flow=email`, which verifies the token hash (works on another device) or exchanges a same-browser PKCE code. Every path runs `admitStudentSession`, so admin and suspended accounts are refused exactly as with Google. Expired or used links return to `/login?error=link`. Legacy `type=email` links on `/auth/callback` and `/auth/confirm` are gated the same way; password recovery is unchanged. Settings → **Sign-in** shows the email and explains there is no password; the password-change action was removed. Existing student passwords remain in Supabase but are no longer used by the app.

**Setup (per Supabase project):**

1. **Authentication → Emails → Templates:** paste `docs/email-templates/sign-in-code.html` into **Magic link** and the updated `confirm-signup.html` into **Confirm signup** (both contain `{{ .Token }}`). Without this, Supabase's default magic-link email has no code.
2. **Authentication → Providers → Email:** keep Email enabled and **Email OTP length** at 6 (the UI says "6 digit code"; the action accepts 6–10 digits). Expiry: 1 hour or less.
3. Keep `APP_URL/auth/callback**` in the redirect allow list.
4. Configure custom SMTP before launch. Supabase's built-in email sender is limited to a few messages per hour and is not for production. The UI enforces a 60-second resend cooldown; Supabase enforces its own per-address limit (default 60 s), reported as "Wait a minute".

**Verify** against a real mailbox in the test project: new address → code works and lands on `/dashboard` as a student; existing address → code works; the link works in the same browser and in another browser; a wrong or reused code shows the error; an admin's email is refused with the admin-portal link; `next` survives (e.g. from Save project).
