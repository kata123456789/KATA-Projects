# Supabase email templates

Paste each file into Supabase **Authentication → Emails → Templates**. These are the only emails the app sends.

| Supabase template | Subject | File |
|---|---|---|
| Magic link | `{{ .Token }} is your Ambition Archive sign-in code` | `sign-in-code.html` |
| Confirm signup | `{{ .Token }} is your Ambition Archive verification code` | `confirm-signup.html` |
| Reset password | `Reset your Ambition Archive password` | `reset-password.html` |

Student sign-in emails show the one-time code (`{{ .Token }}`) and a link. Supabase sends **Magic link** to existing accounts and **Confirm signup** to new addresses when email confirmation is on, so both must contain the code. Links use `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=...`, which `/auth/callback` verifies (see `docs/AUTH_SETUP.md`). Do not change the link format without changing the route. All three share one layout (grey page, centred wordmark, rounded light card, large code box, footer links to Help, Terms and Privacy via `{{ .SiteURL }}`). They use inline styles and tables for email-client compatibility, and no images. Putting the code first in the subject lets Gmail show its "Copy code" card. The code emails say the code "expires in 1 hour": keep Supabase's **Email OTP expiry** at 3600 seconds, or edit that sentence to match. Invite user, Change email and Reauthentication are not used by the app, so leave them as they are.

After pasting, test both against a real mailbox, as `docs/AUTH_SETUP.md` requires.
