# Public launch checklist

**Launch is blocked until every item below is done or explicitly waived by the owner.** In particular, the owner and a qualified legal reviewer must approve final Privacy and Terms text. The live policy pages are marked as drafts and excluded from indexing; keep those markings until the facts below are verified and approved.

Last reviewed: 9 December 2026. Sources: `docs/IMPLEMENTATION_PROGRESS.md`, `docs/MEDIA_STORAGE_FOUNDATION.md`, `docs/AUTH_SETUP.md`, `docs/REPORTS_AND_UNPUBLICATION.md`, `docs/RESPONSIVE_QA.md`, `docs/ACCESSIBILITY_AUDIT.md`.

## 1. Owner and legal decisions (hard blockers)

- [ ] **TODO(owner):** Confirm the archive operator's legal identity and a working, monitored contact route. Add only verified contact details to the published policies.
- [ ] **TODO(owner/legal):** Decide which privacy laws and student protections apply to the launch, including how student content and requests are handled. Set up any legally required processes before launch.
- [ ] **TODO(owner/legal):** Document the real data categories, purposes, service providers (Supabase, host, email/SMTP), security and request logging, access, any data transfers, and how accounts and projects are removed. State retention periods only once the actual practice is known.
- [ ] **TODO(owner/legal):** Decide what licence contributors grant for displaying their work, whether visitors may reuse it, and how attribution, copyright complaints, privacy reports and removal disputes are handled.
- [ ] **TODO(owner/legal):** Review the final terms, including any governing-law and dispute clauses the owner chooses. Do not publish a guessed jurisdiction or address.
- [ ] Replace the draft Privacy and Terms with the approved text. Remove the draft-only `noindex` from `app/privacy/page.tsx` and `app/terms/page.tsx`, then check every policy, footer and menu link.
- [ ] **TODO(owner):** Decide whether Newsletter and Contact us ship at launch (approved in principle, not built). If they ship: build them with a subscriber table, an admin inbox, rate limiting and policy coverage. If not: make sure no UI links to them.
- [ ] **TODO(owner):** Decide on Google sign-in and Help Centre (currently undecided). If they are out of scope, confirm the UI has no dead links to them.

## 2. Security and safety blockers

- [ ] **PDF malware scanning.** No trusted scanner, release process or quarantine operation exists. PDFs stay `pending` and block submission. Either connect a scanner to `recordPdfScanResult` and define how a PDF is cleared or removed, or have the owner explicitly decide to disable PDF uploads for launch.
- [ ] **Image safety.** Sharp removes image metadata, but there is no image content moderation or malware scan. The owner should either accept that human review is the only control or add scanning.
- [ ] **Orphaned Storage cleanup.** Add a reconciliation job for private objects left behind when a cleanup step fails (`docs/MEDIA_STORAGE_FOUNDATION.md`).
- [ ] **Proxy trust for report rate limiting.** The deployment ingress must overwrite `X-Forwarded-For` with the real client address and block direct access to the origin. Verify this on the real host. Add a server-checked CAPTCHA if abuse continues.
- [ ] **Next.js security advisory.** Version 16.4.6 is installed. Re-run `npm run build` and `npm audit`, and confirm the advisory found on 16.4.2 no longer appears. Fix or formally accept the 7 moderate dev-tooling `minimatch` advisories.
- [ ] Run a full security review: RLS, admin separation, media authorization, editorial Markdown rendering, and checks that no secret appears in the browser bundle or in `NEXT_PUBLIC_` variables.
- [ ] Rotate the local `SUPABASE_SECRET_KEY`, which was found to be stale on 22 October. Production must use its own secret, held only in the host's secret manager.
- [ ] Confirm the public media cache trade-off (up to 60 s of stale public media on other instances) is acceptable on the chosen host.

## 3. Production environment

- [ ] Create a **separate production Supabase project**; do not launch on the test archive `amnvfudtqdmuptrixbkq`. Apply every migration in order and confirm the recorded versions match the filenames.
- [ ] Seed only the real categories. Run the security advisors and confirm `project-media` and `editorial-media` are private.
- [ ] Bootstrap the first admin account through a privileged, documented process (there is no admin signup), then confirm it can sign in only at `/admin/login`.
- [ ] Choose the host and domain. Set `APP_URL` (HTTPS), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` per environment.
- [ ] Configure Supabase Auth: set the Site URL, add `APP_URL/auth/callback**` to the redirect allow list, enable email/password, and choose the Confirm email setting.
- [ ] Configure reliable SMTP and the Confirm signup and Reset password email templates (`docs/AUTH_SETUP.md`). Test delivery to a real mailbox.
- [ ] Set up error monitoring/logging and database backups, and write a restore procedure.

## 4. Remove demo content (test archive)

- [ ] **Demo batch 1:** six projects from `scripts/demo-projects.json` (`demo-` slugs, "Demo:" titles, covers from `demo pics/`). There is **no removal script yet**; write and run one, then delete their Storage objects.
- [ ] **Demo batch 2 (added 9 December):** 40 projects. Run `npx supabase db query --linked -f scripts/demo-batch2-remove.sql`, then `node --env-file=.env.local scripts/demo-batch2.mjs --remove-images`.
- [ ] **Demo opportunities and blog posts:** 36 items. Run `npx supabase db query --linked -f scripts/editorial-demo-remove.sql`, then `node --env-file=.env.local scripts/editorial-demo.mjs --remove-images`. Confirm `/opportunities` and `/blog` show their empty states. If any blog guide is worth keeping, an admin rewrites it as a real post first, without the "Demo:" label.
- [ ] Delete the disposable test student account(s) and any test reports, reviews or bookmarks.
- [ ] Remove placeholder copy taken from the `Design Screens/` mockups from shipped pages.
- [ ] Confirm that `/dev/*` routes return 404 in the production build.

## 5. Verification still outstanding

- [ ] End-to-end signed-in journeys: signup, email confirmation, login, logout and password reset with real email delivery, and session expiry.
- [ ] Student journey: create a project, complete Overview, Research, Media and Review, upload in the browser (picker, progress, retry, refresh, mobile), preview, submit, edit after approval, bookmarks and settings.
- [ ] Admin journey: review queue, approve, reject with feedback, parallel/stale decision (409), categories, reports, unpublish, and opportunities/blog create, edit and publish.
- [ ] Capture the authenticated admin portal at mobile, tablet and desktop widths (never done).
- [ ] Browser axe/Playwright run plus a manual keyboard and screen-reader walkthrough for guest, student and admin (Prompt 29).
- [ ] Visual pass of every route against `Design Screens/` at mobile, tablet and desktop, including reduced motion. The theme is light only, so confirm no leftover dark-theme toggle or styles.
- [ ] Re-run every rollback-only permission suite in `tests/*.sql` and the HTTP/parallel scripts against a disposable database, after the final migrations.
- [ ] Final gate: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `git diff --check` all pass.

## 6. SEO, polish and documentation

- [ ] Add `app/robots.ts` and `app/sitemap.ts` (published projects, categories, opportunities, blog), plus default Open Graph metadata and images.
- [ ] Check page titles and descriptions on all public routes, and confirm that admin, dashboard and auth pages are `noindex`.
- [ ] Rewrite `README.md`: it still describes unfinished features. Cover setup, migrations, secrets, admin bootstrap, deployment and known limitations.
- [ ] **Commit the work.** The repository has one commit, and roughly 150 files are modified or untracked. Commit in reviewable pieces and confirm `.env.local`, test credentials and `demo pics/` are not committed.
- [ ] Write the final honest readiness report in `docs/IMPLEMENTATION_PROGRESS.md`.

This list is a release gate, not legal advice and not a claim that the draft policies are complete.
