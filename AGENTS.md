# Repository instructions — Zim Science Projects Archive

## Sources and scope

- **Public name (owner decision, 20 December 2026):** the site launches as **The Ambition Archive**, tagline *Student science projects from Zimbabwe*. Do not use "Zim Science Archive" or similar in public copy: it collides with the Zimbabwe Science Fair ("Zim Science Fair", zimsciencefair.org). "Zim Science Projects Archive" remains only the internal repository/package name; internal identifiers (`zsa-*` cookies, cache tags, sandbox names) stay unchanged. Zenodo archiving is deferred to an opt-in, post-launch feature.
- Before implementation, read `ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md` and inspect all five PNGs in `design-references/`: `Main page.png`, `Main page scrolled.png`, `Category page.png`, `Filter.png`, and `Project detail page.png`. Use `CODEX_IMPLEMENTATION_PROMPTS.md` for the step sequence and update `docs/IMPLEMENTATION_PROGRESS.md` after each step.
- Inspect the repository and preserve compatible existing work before editing. Follow the V2 spec for behavior. **Visual source (owner decision, 30 November 2026):** the mockups in `Design Screens/` supersede the five `design-references/` PNGs and the November Illos/beUI study for styling: white surfaces, near-black text and primary buttons, pale-grey form fields, a single green brand accent (`--brand` #047a4f for Save project, active tabs and detail labels; `--brand-bright` #00d26a for small bright accents; **owner decision, 15 December 2026:** the footer wordmark is faded white (6% opacity), not green; the header Publish button is black (`--primary`), not green; the footer appears only on marketing and editorial pages — `/`, `/about`, `/guidelines`, `/privacy`, `/terms`, `/categories`, `/blog` and `/opportunities` (with their posts) — never on Discover, category project grids, project pages, the student workspace, auth or admin; see `showsSiteFooter` in `components/layout/HideOnAuthRoutes.tsx`), a dark footer, light theme only, and four desktop grid columns (three beside an open filter sidebar). Mockup copy is placeholder text and must not be shipped. Features shown in the mockups that are outside V2 need an explicit owner decision before implementation. **Owner decisions (1 December 2026):** Competing opportunities and a Blog (research guides) are approved and implemented as admin-authored editorial content; Newsletter (store subscribers in our database) and Contact us (form to an admin inbox, rate-limited) are approved in principle but not yet built; Google sign-in and Help Centre remain undecided.
- Implement real responsive React UI; never display a screenshot as a page background or use fabricated production projects, counts, student names, research claims, or success states.
- **Demo data on the test archive:** six demo projects and six demo opportunities/blog posts (all `demo-` slugs, "Demo:" titles) exist only for visual testing and must be removed before launch — see `docs/LAUNCH_CHECKLIST.md`. Never add unlabelled sample content.

## Product and routes

- Keep these public routes: `/`, `/discover`, `/categories`, `/categories/[slug]`, `/projects/[slug]`, `/opportunities`, `/opportunities/[slug]`, `/blog`, `/blog/[slug]`, `/about`, `/guidelines`, `/privacy`, `/terms`.
- Keep these auth routes: `/signup`, `/login`, `/forgot-password`, `/reset-password`.
- Keep these student routes: `/dashboard`, `/dashboard/saved`, `/dashboard/projects/new`, `/dashboard/projects/[id]`, `/dashboard/projects/[id]/edit`, `/dashboard/projects/[id]/preview`, `/settings`. The editor has Overview, Research, Media, and Review steps.
- Keep these admin routes: `/admin/login`, `/admin/reviews`, `/admin/reviews/[revisionId]`, `/admin/categories`, `/admin/reports`, `/admin/projects`, `/admin/opportunities` (+ `/new`, `/[id]`), `/admin/blog` (+ `/new`, `/[id]`).
- **Admin separation (owner decision, 30 November 2026):** administrators are a separate class of account. They sign in only at `/admin/login`, hold a separate HTTP-only session cookie (`zsa-admin-auth`, see `lib/supabase/admin-session.ts`), and see only the admin portal shell — no public header/footer, Publish, dashboard, bookmarks, or settings. `getAdminAccess()` reads only the admin session; the student session never grants admin access. Student `/login` rejects admin accounts, the student viewer treats them as guests, and RLS requires an active `student` profile for project, revision, and bookmark writes. Do not add admin links to the public site.
- Use normal email/password signup, login, logout, and reset. New accounts are students; admin promotion is privileged. Do not add location, school location, age/date-of-birth, guardian-consent onboarding, or school-account flows. Legal/policy review remains a launch prerequisite.
- Keep functional bookmarks. Do not add likes, comments, followers, messaging, or a social feed.

## Data and security invariants

- Use the nine application tables from V2: `profiles`, `categories`, `projects`, `project_revisions`, `project_media`, `saved_projects`, `moderation_reviews`, `content_reports`, `audit_events`, plus Supabase Auth. The owner approved a tenth, `editorial_posts` (opportunities and blog posts; admin-write only, public reads published rows, writes audited by trigger), with cover images in the private `editorial-media` bucket served through `/api/editorial/[id]/cover`. Post bodies use the safe Markdown subset in `lib/editorial/markdown.ts`; never render editorial text as raw HTML.
- Public lists, counts, search, detail, and media access expose only the currently published, approved revision. Join through `projects.published_revision_id`; do not infer public content from the latest revision. An approved revision remains public while its update awaits review, until it is replaced or unpublished.
- Enforce owner and admin authorization on the server and in Row Level Security. Students manage only their own drafts, media, and bookmarks. UI visibility is not an authorization check. Never allow self-assigned admin roles.
- Store uploads privately. Validate files and ownership before upload or signed delivery; never expose draft files or raw storage keys publicly. Submitted revisions and their media are immutable; changes create a new draft revision. Make moderation decisions atomic and auditable.
- Never place service-role or other privileged secrets in browser code, `NEXT_PUBLIC_` variables, examples, logs, or commits. Do not touch production data or infrastructure without explicit authorization.

## Verification and reporting

- Work in small milestones. Run relevant type checks, lint, tests, migrations, permission checks, and visual comparisons when they become available. Do not label a feature verified without actual evidence; record unavailable checks and blockers plainly.
- After each implementation prompt, update `docs/IMPLEMENTATION_PROGRESS.md` with status, completed checklist items, tests run and results, decisions, and blockers. Report the exact files changed, user-visible behavior, checks actually run, security implications, configuration needed, and remaining issues. Do not advance past a failed required gate.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
