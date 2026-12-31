# Public launch checklist

**Launch is blocked until every item below is done or explicitly waived by the owner.** In particular, the owner and a qualified legal reviewer must approve final Privacy and Terms text. The live policy pages are marked as drafts and excluded from indexing; keep those markings until the facts below are verified and approved.

Last reviewed: 27 December 2026. Sources: `docs/IMPLEMENTATION_PROGRESS.md`, `docs/MEDIA_STORAGE_FOUNDATION.md`, `docs/AUTH_SETUP.md`, `docs/REPORTS_AND_UNPUBLICATION.md`, `docs/RESPONSIVE_QA.md`, `docs/ACCESSIBILITY_AUDIT.md`.

## 1. Owner and legal decisions (hard blockers)

- [ ] **TODO(owner):** Confirm the archive operator's legal identity and a working, monitored contact route. Add only verified contact details to the published policies.
- [ ] **TODO(owner/legal):** Decide which privacy laws and student protections apply to the launch, including how student content and requests are handled. Set up any legally required processes before launch.
- [ ] **TODO(owner/legal):** Document the real data categories, purposes, service providers (Supabase, host, email/SMTP), security and request logging, access, any data transfers, and how accounts and projects are removed. State retention periods only once the actual practice is known.
- [ ] **TODO(owner/legal):** Decide what licence contributors grant for displaying their work, whether visitors may reuse it, and how attribution, copyright complaints, privacy reports and removal disputes are handled.
- [ ] **TODO(owner/legal):** Review the final terms, including any governing-law and dispute clauses the owner chooses. Do not publish a guessed jurisdiction or address.
- [ ] **Privacy and Terms rewritten as complete plain-language drafts (27 December 2026)** in `app/privacy/page.tsx` and `app/terms/page.tsx`. They describe what the archive actually does. Fill the nine blanks in `lib/legal.ts` (operator name and location, contact email, governing law, data protection authority, request response days, contact-message and moderation-record retention, effective date), have a qualified lawyer approve the text, then set `legalReviewComplete: true`. The draft notice and `noindex` then go automatically. Owner/legal should specifically confirm: the contributor licence (non-exclusive, while published) and visitor reuse (read, link, short quotes with credit); the under-18 approach (asks for parent/guardian permission but does not verify it, per the no-age-onboarding decision); whether Zimbabwe's data protection law requires more for children's data; and that there is no indemnity clause (left out deliberately, because many users are minors). Re-check every policy, footer and menu link after approval.
- [x] **Newsletter deferred (owner decision, 27 December 2026).** Not built and not linked anywhere; revisit after launch.
- [ ] **Contact us ships at launch (owner decision, 27 December 2026).** Built: `/contact` form → `POST /api/contact` (same-origin, honeypot, 3 messages an hour per hashed address) → private `contact_messages` table → admin inbox at `/admin/messages` (mark handled, reopen, delete; all audited without personal data). **Applied to production 30 December 2026** (`db push --project-ref ltzjjdkdfbdeemkqrwpo`; a rolled-back dry run of migration + `tests/contact-permissions.sql` passed first, the suite passed again on the live schema, RLS on, 0 rows, 0 fixtures left). **Blocker:** the live `POST /api/contact` returns 503 although the function is visible to the API (publishable key gets 42501 as designed), so the server's service-role call is failing: check that Vercel Production `SUPABASE_SECRET_KEY` is the production project's secret key (it is a sensitive variable and could not be read back), redeploy, then send a real message end to end. Not yet applied to the test archive (CLI 403). decide how long messages are kept and how admins learn a new one arrived (there is no email notification yet); and cover contact messages in the Privacy text.
- [x] Help Center is built (31 December 2026: categories, articles and search in `lib/help/articles.ts`; no ticketing). Re-read every answer against the live behaviour before launch. (Google sign-in was approved on 24 December and cancelled on 27 December; see below.)
- [x] ~~Google sign-in~~ **Cancelled (owner decision, 27 December 2026):** not needed now or planned. Keep `GOOGLE_SIGN_IN_ENABLED` unset in every environment and leave the Google provider off in production Supabase. Privacy text need not mention Google.

## 2. Security and safety blockers

- [x] **PDF uploads off for launch (owner decision, 13 December 2026).** `PDF_UPLOADS_ENABLED` is unset or `false`: the server rejects PDFs and the editor hides the report upload. Keep it that way in the production environment.
- [ ] **Old pending PDFs.** Drafts that already hold a `pending` PDF can't submit. The editor tells the student to remove it. Before launch, check for any such rows on the production database.
- [ ] **If PDF uploads are turned on later:** apply migration `20261213090000_rebuilt_pdf_replacement.sql`, run `node --env-file=.env.local scripts/setup-pdf-renderer.mjs` once (rerun with `--replace` for Poppler security updates), set `PDF_UPLOADS_ENABLED=true`, then test a real upload end to end. Also add a per-student upload rate limit, because every PDF upload starts a billed sandbox.
- [ ] **Image safety.** Sharp removes image metadata, but there is no image content moderation or malware scan. The owner should either accept that human review is the only control or add scanning.
- [ ] **Orphaned Storage cleanup.** Add a reconciliation job for private objects left behind when a cleanup step fails (`docs/MEDIA_STORAGE_FOUNDATION.md`).
- [ ] **Proxy trust for report rate limiting.** The deployment ingress must overwrite `X-Forwarded-For` with the real client address and block direct access to the origin. Verify this on the real host. Add a server-checked CAPTCHA if abuse continues.
- [ ] **Next.js security advisory.** Version 16.4.6 is installed. Re-run `npm run build` and `npm audit`, and confirm the advisory found on 16.4.2 no longer appears. Fix or formally accept the 7 moderate dev-tooling `minimatch` advisories.
- [ ] Run a full security review: RLS, admin separation, media authorization, editorial Markdown rendering, and checks that no secret appears in the browser bundle or in `NEXT_PUBLIC_` variables.
- [ ] Rotate the local `SUPABASE_SECRET_KEY`, which was found to be stale on 22 October. Production must use its own secret, held only in the host's secret manager.
- [ ] Confirm the public media cache trade-offs are acceptable: after an unpublish, a visitor's browser (or a shared proxy) may keep an image for up to 5 minutes, and if a CDN purge fails, Vercel's CDN keeps it for up to 24 h. Failed purges are logged as "CDN cache purge failed"; watch for that line in the production logs.

## 3. Production environment

- [x] Create a **separate production Supabase project**; do not launch on the test archive `amnvfudtqdmuptrixbkq`. Apply every migration in order and confirm the recorded versions match the filenames. **Done 27 December 2026:** production ref `ltzjjdkdfbdeemkqrwpo`; all 23 migrations applied with `npx supabase db push --linked --project-ref ltzjjdkdfbdeemkqrwpo --skip-vault` (no seed); the 23 recorded versions match the filenames; RLS is on for all 10 public tables. Apply future migrations the same way and keep the local link on the test project.
- [x] Seed only the real categories. Run the security advisors and confirm `project-media` and `editorial-media` are private. **Done 27 December 2026:** the migrations created the 14 active categories plus inactive Biology; both buckets have `public = false`; `supabase db advisors` reports no security issues and no warnings or errors. Its INFO-level notes are unused indexes (expected on an empty database) and two unindexed foreign keys on `editorial_posts.created_by` / `updated_by` (low impact on a small, admin-only table).
- [ ] Bootstrap the first admin account through a privileged, documented process (there is no admin signup), then confirm it can sign in only at `/admin/login`. **Bootstrapped 27 December 2026:** the user was created in the dashboard (Authentication → Users → Add user, auto-confirmed), then promoted with `update public.profiles set role = 'admin' where id = '<user id>' and role = 'student'`, run via `npx supabase db query --linked --project-ref ltzjjdkdfbdeemkqrwpo`. Still to do: test that it signs in at `/admin/login` and is refused at `/login`, which needs the production deployment.
- [ ] **Domain for The Ambition Archive.** Register the chosen domain (WHOIS showed `ambitionarchive.org`, `.com` and `.net` unregistered on 20 December 2026; confirm at a registrar, and check `.co.zw` with a Zimbabwean registrar). Run a WIPO Global Brand Database search for "Ambition Archive" and check social handles before public branding.
- [x] Choose the host and domain. Set `APP_URL` (HTTPS), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` per environment. **Done 27 December 2026:** Vercel project `ambition-archive` serves `theambitionarchive.org` (Cloudflare DNS). The Production variables now point at the production Supabase project, with `APP_URL=https://theambitionarchive.org`, and that deployment was redeployed. The Preview variables still point at the test archive.
- [x] Configure Supabase Auth: set the Site URL, add `APP_URL/auth/callback**` to the redirect allow list, enable the Email provider (student email codes and admin passwords), set Email OTP length to 6, and choose the Confirm email setting. **Done 27 December 2026 on production** through the Management API: Site URL `https://theambitionarchive.org`; allow list `https://theambitionarchive.org/auth/callback**` and `https://www.theambitionarchive.org/auth/callback**`; Email provider on; OTP length 6 (was 8) with expiry 3600 s; Confirm email left on, so new addresses get the Confirm signup template, which contains the code; minimum password length 8 (was 6) to match `app/actions/auth.ts`.
- [ ] Configure reliable SMTP and the Magic link (sign-in code), Confirm signup and Reset password email templates (`docs/AUTH_SETUP.md`). **Configured 27 December 2026:** Resend SMTP (`smtp.resend.com:465`, sender `no-reply@theambitionarchive.org`, "The Ambition Archive"). The production project currently shares the test project's Resend API key; swap in a production-only key before launch. All three template bodies match `docs/email-templates/`, and the subjects follow its README. The email rate limit is 30/hour. Resend's free plan allows 100 emails a day across both projects. Still to do: test delivery to a real mailbox. Test delivery to a real mailbox. Supabase's built-in mailer is heavily rate-limited, so student sign-in codes and password reset will fail at real volume without a proper SMTP provider.
- [ ] Set up error monitoring/logging and database backups, and write a restore procedure. As of 9 December the code has no error-tracking, analytics or logging integration.
- [ ] **Analytics (deferred, owner decision 23 December 2026).** PostHog is not set up yet. When added, start cookieless (no cookies/localStorage, no autocapture, no session replay, no `identify()` on student accounts) and update `/privacy`; consent-based tracking needs legal review first.

## 4. Scale and operations (needed for many users)

- [ ] **Public images on the CDN: verify on a Vercel deployment.** The code was built on 20 December (`/api/media/public/[id]`, resized widths, tag purge). To verify on a deployment: request a cover twice and confirm `x-vercel-cache: HIT` on the second request. Unpublish that project and confirm the same URL returns 404 within seconds (no stale `HIT`). Repeat for a replaced revision and for a published editorial cover. The purge cannot be tested locally.
- [ ] **Bot and abuse protection.** Add bot protection or a server-checked CAPTCHA to the email-code request (it sends mail to any address), admin login, password reset and reports, in addition to the `X-Forwarded-For` check in section 2 (`app/api/projects/[slug]/reports/route.ts`).
- [ ] **Moderation capacity.** Every submission waits for a human admin. Decide how many reviewers are needed, the target review time students are told, and how reviewers learn that the queue is growing.
- [ ] **Load and plan limits.** Load-test the public pages, search and image delivery against the production Supabase plan's limits on database connections, storage egress and auth email, and choose plans that match expected traffic.

## 5. Remove demo content (test archive)

- [ ] **Demo batch 1:** six projects from `scripts/demo-projects.json` (`demo-` slugs, "Demo:" titles, covers from `demo pics/`). There is **no removal script yet**; write and run one, then delete their Storage objects.
- [ ] **Demo batch 2 (added 9 December):** 40 projects. Run `npx supabase db query --linked -f scripts/demo-batch2-remove.sql`, then `node --env-file=.env.local scripts/demo-batch2.mjs --remove-images`.
- [ ] **Demo content refresh (23 December):** all published demo projects (46 minus the unpublished `demo-smart-composting-system`) now publish an approved revision 2 with realistic *invented* sample text and Unsplash photos (`scripts/demo-refresh.mjs`, `scripts/demo-content/manifest.json`). Unpublish them with the batch-1/batch-2 removal SQL, then run `node --env-file=.env.local scripts/demo-refresh.mjs --remove-images`. The figures in these texts are not real research and the text no longer says so inline; the "Demo:" title and "Archive Demo · Sample project" byline are the only markers.
- [ ] **Demo opportunities and blog posts:** 36 items. Run `npx supabase db query --linked -f scripts/editorial-demo-remove.sql`, then `node --env-file=.env.local scripts/editorial-demo.mjs --remove-images`. Confirm `/opportunities` and `/blog` show their empty states. If any blog guide is worth keeping, an admin rewrites it as a real post first, without the "Demo:" label.
- [ ] Delete the disposable test student account(s), the demo accounts `demo.student@zsa-test.invalid` and `demo.admin@zsa-test.invalid` (created 13 December; credentials in ignored `.env.demo-accounts.local`), and any test reports, reviews or bookmarks.
- [ ] Remove placeholder copy taken from the `Design Screens/` mockups from shipped pages.
- [ ] Confirm that `/dev/*` routes return 404 in the production build.

## 6. Verification still outstanding

- [ ] End-to-end signed-in journeys: email-code signup and login (code and link, same and other device), logout, admin password reset with real email delivery, and session expiry.
- [ ] Student journey: create a project, complete Overview, Research, Media and Review, upload in the browser (picker, progress, retry, refresh, mobile), preview, submit, edit after approval, bookmarks and settings.
- [ ] Admin journey: review queue, approve, reject with feedback, parallel/stale decision (409), categories, reports, unpublish, and opportunities/blog create, edit and publish.
- [ ] Capture the authenticated admin portal at mobile, tablet and desktop widths (never done).
- [ ] Browser axe/Playwright run plus a manual keyboard and screen-reader walkthrough for guest, student and admin (Prompt 29).
- [ ] Visual pass of every route against `Design Screens/` at mobile, tablet and desktop, including reduced motion. The theme is light only, so confirm no leftover dark-theme toggle or styles.
- [ ] Re-run every rollback-only permission suite in `tests/*.sql` and the HTTP/parallel scripts against a disposable database, after the final migrations.
- [ ] Final gate: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `git diff --check` all pass.

## 7. SEO, polish and documentation

- [ ] Add `app/robots.ts` and `app/sitemap.ts` (published projects, categories, opportunities, blog), plus default Open Graph metadata and images.
- [ ] Check page titles and descriptions on all public routes, and confirm that admin, dashboard and auth pages are `noindex`.
- [ ] Rewrite `README.md`: it still describes unfinished features. Cover setup, migrations, secrets, admin bootstrap, deployment and known limitations.
- [ ] **Commit the work.** As of 9 December the working tree is clean and the repository has 6 commits. Keep committing in reviewable pieces, and before launch confirm that `.env.local`, test credentials and `demo pics/` were never committed.
- [ ] Write the final honest readiness report in `docs/IMPLEMENTATION_PROGRESS.md`.

## Suggested order

1. Owner and legal decisions (section 1).
2. Production Supabase project, SMTP, monitoring and backups (section 3).
3. CDN caching for public images and bot protection (section 4).
4. Demo content removal (section 5).
5. End-to-end, accessibility and permission verification (section 6).
6. robots, sitemap, README and the final readiness report (section 7).

This list is a release gate, not legal advice and not a claim that the draft policies are complete.
