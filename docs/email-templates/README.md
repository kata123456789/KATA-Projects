# Supabase email templates

Paste each file into Supabase **Authentication → Emails → Templates**. These are the only two emails the app sends.

| Supabase template | Subject | File |
|---|---|---|
| Confirm signup | `Confirm your email for The Ambition Archive` | `confirm-signup.html` |
| Reset password | `Reset your Ambition Archive password` | `reset-password.html` |

Links use `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=...`, which `/auth/callback` verifies (see `docs/AUTH_SETUP.md`). Do not change the link format without changing the route. The templates use inline styles and tables for email-client compatibility, and no images. Magic link, Invite user, Change email and Reauthentication are not used by the app, so leave them as they are.

After pasting, test both against a real mailbox, as `docs/AUTH_SETUP.md` requires.
