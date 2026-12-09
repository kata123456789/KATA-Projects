# Auth setup and verification

The app uses Supabase email/password Auth with cookie sessions refreshed by Next.js `proxy.ts`. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are the only browser-visible credentials. Set `APP_URL` to the app origin for email links. Never add a service-role or secret key to a `NEXT_PUBLIC_` variable.

`APP_URL` is required whenever the app runs with `next start`, including on localhost. For the default local port, set `APP_URL=http://localhost:3000` in ignored `.env.local` and restart the server after changing it. Without this value, signup stops before contacting Supabase and the form shows a generic creation error. Deployments must set their own HTTPS origin and matching Auth redirect allow list.

In Supabase **Authentication → URL Configuration**, set the Site URL to the app origin and allow `APP_URL/auth/callback**` for both local development and each deployment origin. Enable email/password signups in **Authentication → Providers → Email**. If **Confirm email** is enabled, keep it enabled; the app handles a confirmed session without extra onboarding fields. Configure reliable SMTP for real delivery before release. Admins must be promoted only through a privileged process; the `auth.users` trigger inserts a `profiles` row with default `student`, and RLS prevents self-promotion.

For server-side email links with PKCE, configure the **Confirm signup** template link as:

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
