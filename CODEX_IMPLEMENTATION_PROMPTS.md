# Zim Science Projects Archive — Complete Codex Prompt Playbook

**Edition:** 1.0 · 21 October 2026  
**Purpose:** A sequential, copy-and-paste set of prompts for OpenAI Codex to **build, verify, polish, and prepare the MVP for launch**.  
**Companion source of truth:** `ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md`  
**Visual source of truth:** Five PNG screenshots in `design-references/`  
**Target application:** Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth + PostgreSQL + Storage.

> **IMPORTANT:** This is a *prompt execution playbook*, not a request to run every prompt in a single Codex message. Paste the prompts **in numerical order**, verify the result of each one, and only proceed when its exit criteria are met. If a feature already exists and is correct, ask Codex to verify it and skip unnecessary rewrites.

---

## A. Prepare the Codex workspace

### Required files at the repository root

```text
your-repository/
├── ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md
├── CODEX_IMPLEMENTATION_PROMPTS.md              # this file
├── design-references/
│   ├── Main page.png
│   ├── Main page scrolled.png
│   ├── Category page.png
│   ├── Filter.png
│   └── Project detail page.png
└── ...existing source files...
```

If using `ZIM_SCIENCE_ARCHIVE_CODEX_REFERENCE_PACK.zip`, unzip it **into the repo root** so the spec and five images retain their expected paths; also place this playbook in the root. Never embed screenshot PNGs as the page background; Codex must implement actual React components and responsive CSS.

### What the five screenshots mean

| Screenshot | Design requirement |
|---|---|
| `Main page.png` | Small restrained top navigation, centered two-line homepage hero, grey secondary CTA, black Publish CTA, search/filter toolbar, four-column cards. |
| `Main page scrolled.png` | Toolbar directly followed by the dense simple grid, without extra marketing sections interrupting it. |
| `Category page.png` | Centered category name, live project count, toolbar, four-column category results grid. |
| `Filter.png` | Pale-grey expanded desktop filter sidebar with category/year checkboxes; three-column results grid beside it. |
| `Project detail page.png` | Split project header: category/title/summary/byline/share left and image right; broad stacked grey research sections below. |

### Product decisions that every prompt must preserve

- The platform initially targets **Zimbabwe** but **does not collect location, country, province, city, GPS, IP location, school location, or addresses**.
- **Normal email-and-password registration/login**, logout, and password reset. **No age-verification UI, date-of-birth fields, guardian-consent onboarding, or school accounts** in this MVP. Obtain appropriate legal/policy review before public launch; don't imply removing workflows waives legal obligations.
- Three access roles: guest, student, administrator. New registrations get **student** only; no self-selected admin role.
- Guests can freely browse only **approved, currently published** projects. Students can save/bookmark projects and manage only their own submissions. Admins moderate publication.
- A published revision remains public while a new revision is awaiting approval.
- Bookmarks are functional because the screenshots show the icon. No likes/comments/followers/chat/social feed.
- **Screenshots override old green-accent concepts**: near-monochrome public UI, white background, black text/buttons, pale-grey controls, simple cards. Status-only color is fine.
- Use the **nine application tables** from V2: `profiles`, `categories`, `projects`, `project_revisions`, `project_media`, `saved_projects`, `moderation_reviews`, `content_reports`, `audit_events` (+ Supabase Auth).

### Daily working procedure

1. Open Codex on the **correct repository** and ensure it can read the files above.
2. Start with Prompt **00** for a new repo; use **R1** for subsequent Codex sessions if context is lost.
3. Paste **one numbered prompt** at a time. Do not paste the explanatory commentary outside code fences unless necessary.
4. Ask Codex to report **files changed**, **tests actually run**, **results**, **configuration needed**, and **remaining blockers**.
5. If credentials, production access, or a manual dashboard setting is needed, **supply it safely yourself**. Do not put secrets into chat, commits, `.env.example`, screenshots, or browser variables.
6. Do not move on while TypeScript, build, migrations, permissions, or key interactions are broken. Use **R2** to fix a failing step.
7. Commit or checkpoint after a verified milestone. Use **R5** for a review before a commit.

**Priority order:** correctness and authorization → visual structure faithful to screenshots → responsive/a11y polish → performance.

---

# PHASE 0 — REPOSITORY UNDERSTANDING & BUILD PLAN

## Prompt 00 — Repository audit (no implementation yet)

**When:** First Codex message.  
**Goal:** Understand the repository and prevent destructive guessing.

```text
You are the implementation engineer for Zim Science Projects Archive.

First READ the entire ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md file, then examine all five images in design-references/: Main page.png, Main page scrolled.png, Category page.png, Filter.png, and Project detail page.png. Also read CODEX_IMPLEMENTATION_PROMPTS.md for the prompt sequence.

Audit the repository BEFORE changing files. Inspect the framework/package manager, package scripts, source tree, git status, installed dependencies, current routes/components, environment variable requirements, tests, migrations, and Supabase configuration. Identify existing working functionality and deviations from the V2 spec.

Output:
1. Current implementation inventory: present, partial, missing.
2. The current tech stack and commands verified from package.json/lockfiles.
3. The exact location/availability of each reference image and the spec.
4. A gap analysis grouped by public UI, Auth, schema/RLS, storage, student flow, admin, tests, and deployment.
5. A safe implementation plan based on the milestones in V2 and the prompts in this playbook.
6. Blocking questions ONLY if necessary to safely proceed.

DO NOT implement the product, reset the repository, install dependencies, overwrite configuration, run destructive database commands, or modify production data in this audit. Do not invent facts about completed features. Stop after the report.
```

**Exit criteria:** A concrete file-aware audit and an ordered plan; no destructive edits.

## Prompt 01 — Create durable implementation instructions and progress tracker

**When:** After approving the audit.  
**Goal:** Give future Codex sessions durable repository context.

```text
Use ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md as the primary specification and inspect existing files before editing.

Create or update AGENTS.md (only if the repo does not already contain an equivalent; preserve any valid existing rules) and docs/IMPLEMENTATION_PROGRESS.md.

AGENTS.md must explain: read V2 and five screenshots first, screenshots' precedence, minimal monochrome styling, routes, no location/age/guardian onboarding, normal email/password auth, nine-table data model, approved-only public visibility, owner/admin checks, private uploads, immutable submitted revisions, no fake production data, and never leak privileged secrets. Require real verification and concise completion reports after implementation tasks.

IMPLEMENTATION_PROGRESS.md must track each milestone with statuses: not started, in progress, verified, blocked; contain a short checklist of deliverables and tests for each. Include unresolved environment or access blockers and decisions made; avoid duplicating the full spec.

Implement only these documentation changes now. Show exact file paths changed and summarize how future steps will record progress. Do not claim any feature is working unless tested.
```

**Exit criteria:** `AGENTS.md` and a usable progress tracker exist; no unrelated implementation.

## Prompt 02 — Screenshot analysis and visual architecture

**When:** Before writing UI components.  
**Goal:** Translate screenshots into measurable component and layout rules.

```text
Inspect all five design-references PNGs directly and read V2 sections 1–5. Produce docs/DESIGN_IMPLEMENTATION_PLAN.md for implementation, not just a description.

Document:
- Navbar order, height, desktop/mobile behavior and active link underline.
- Homepage centered hero typography, generous whitespace, two CTA hierarchy.
- Filter/Search/Category/Sort toolbar positions and control states.
- 4-card desktop grid when filters closed, 3-card results grid alongside open desktop sidebar; responsive tablet/mobile behavior.
- Card cover aspect ratio, very light border, title/summary truncation, small action, top-right functional bookmark.
- Centered category heading plus actual category count.
- Project detail 2-column header and full-width grey stacked research panels.
- The same design language for missing Auth, dashboard, editor, uploads, and admin screens.

Propose concrete Tailwind breakpoints and CSS tokens; explicitly compare to screenshot composition. Include accessible focus, keyboard, loading, empty and error states.

Do not build the UI yet. Do not introduce new decorative sections, gradients, purple or green branding, charts, or faux screenshot-background rendering. Update progress tracker accordingly.
```

**Exit criteria:** A practical layout/component plan covering screenshot and inferred pages.

---

# PHASE 1 — APP FOUNDATION, DATABASE, SECURITY & AUTHENTICATION

## Prompt 03 — Establish the app foundation safely

**Goal:** A clean buildable foundation that fits the audited repository.

```text
Implement the app foundation using the existing repository wherever possible. If the repo is empty, scaffold supported Next.js App Router + React + TypeScript (strict mode) + Tailwind CSS. Prefer the repo's existing package manager; pin dependencies and commit the lockfile. Check current official documentation before selecting version-specific Next.js or Supabase APIs.

Set up clear folders for app routes, shared components, domain-specific components, validation, server-only data access, typed data contracts, and Supabase clients. Create .env.example with names and descriptions of necessary variables but NO real secrets. Configure a minimal test/lint/typecheck/build toolchain with scripts matching the actual installed tools.

Set up a base page shell and neutral global CSS. Avoid building complex pages yet. Do not overwrite working repo code for convenience, invent scripts, or generate mock live content. Show the intended route and component structure without creating unused giant boilerplate.

Run the available typecheck, lint, and production build commands. Fix introduced failures; distinguish preexisting failures from new ones. Update docs/IMPLEMENTATION_PROGRESS.md with results.

Acceptance: app starts locally, foundation builds, no secrets committed, strict types enabled.
```

## Prompt 04 — Design tokens and reusable UI primitives

**Goal:** Implement the restrained design once and reuse it everywhere.

```text
Use the five screenshots and docs/DESIGN_IMPLEMENTATION_PLAN.md to implement the shared design system. Prefer Tailwind tokens/CSS variables based on V2: white background, near-black type/primary buttons, #F0F0F0-style grey inputs/panels, subtle #E8E8E8 borders, Inter/system sans, minimal radii, no heavy drop shadows or gradients.

Implement accessible reusable primitives for Button (primary/secondary/quiet/destructive), Input/SearchInput, Select/Popover, Checkbox, Badge/StatusBadge, FormField/ErrorMessage, PageContainer, Divider, EmptyState, ErrorState, LoadingSkeleton, ConfirmDialog, and a toast/status announcement system.

Ensure visible focus and functional keyboard navigation; accessible targets on touch devices; loading and disabled states. Keep components small, typed, and easy to compose. If reusing a UI library, restyle it to match screenshots exactly rather than exposing default SaaS styling.

Add a small component showcase/development route or tests if useful; ensure demo UI is NOT publicly accessible as production content. Run lint/typecheck/build and report results. Do not implement homepage project records yet.
```

## Prompt 05 — Shared navigation, footer, responsive shell

**Goal:** Match the global header from the images on every relevant page.

```text
Implement the shared site shell and responsive header to match screenshots:
left logo glyph, then Explore, Category, More; flexible space; Log in; black Publish button. Thin bottom border, white background, modest header height. Active route has understated underline. No large colored header or marketing banners.

Routes: Explore -> /discover; Category -> /categories; More -> accessible menu for About, Guidelines, Privacy, Terms; Log in -> /login. Publish -> /dashboard/projects/new if signed in, otherwise /login?next=/dashboard/projects/new. Validate return paths to block open redirects. When logged in, replace Log in with a compact account menu for Dashboard, Saved Projects, Settings, and Log out; admin account can reach review queue.

Implement mobile menu with full keyboard and screen-reader support (open/close, Escape, focus handling), keeping Publish accessible. Include a quiet footer with only useful informational links. Reuse the shell on public and authentication pages; dashboard/admin may extend it without changing the branding.

Temporary unavailable routes must have intentional fallback pages, not broken links. Test menus at desktop and mobile widths; run build/typecheck.
```

## Prompt 06 — PostgreSQL schema, migrations and category seed

**Goal:** Create the V2 nine-table schema and enforce data invariants.

```text
Read V2 sections 6–9 in full. Inspect existing migrations and database configuration. Implement repeatable, source-controlled PostgreSQL/Supabase migrations for EXACTLY the nine core application tables plus auth.users linkage:
profiles, categories, projects, project_revisions, project_media, saved_projects, moderation_reviews, content_reports, audit_events.

Implement enums/check constraints, UUID keys, timestamps, uniqueness and foreign keys, indexes for public filtering/search, ownership lookups, moderation queue and saves. Resolve the circular projects.published_revision_id -> project_revisions relationship in migration ordering; ensure the approved revision belongs to its parent project, using suitable constraints and/or a secure transactional invariant. Ensure partial unique index at most one cover image and one PDF per revision, and one moderation decision per submitted snapshot.

Seed eight default categories idempotently: Biology, Chemistry, Physics, Computer Science, Engineering, Agricultural Science, Environmental Science, Mathematics. New users default to student; do not allow self-promotion to admin.

No geographic/age/guardian tables or fields. Do not silently modify a live production database: if access is production or unknown, produce migrations and local verification steps instead. Consult current Supabase docs/changelog and discover CLI subcommands via --help rather than guessing. Apply and verify in a confirmed safe local/development environment only.

Deliver migration files, seed, migration/rollback considerations, schema relationship notes, actual test-query results, and progress update. Stop if database access is unsafe or credentials are absent; do not claim success without running it.
```

## Prompt 07 — RLS and safe read/write boundaries

**Goal:** No private drafts, media metadata or admin records leak to other users.

```text
Implement and TEST Supabase Row Level Security on all exposed application tables. Follow current Supabase documentation for policy syntax, API grants, and storage access. Treat the browser as untrusted and enforce ownership/visibility in database policy and server operations.

Required behavior:
- Guests: read only current published project data and active categories through an intentionally safe public query/DTO; never private drafts or raw sensitive records.
- Students: access their own projects/drafts/status/feedback and own bookmark rows; may mutate ONLY their own draft content, not publication state, owner_id, role or reviewed content.
- Admins: authorized access to review queue, decisions, reports/categories/unpublication; no self-service role elevation.
- Submitted/approved revision snapshots immutable to ordinary students.
- Bookmarks accessible only to owner and only target currently published projects.
- Profile updates cannot alter role/account status.

Use proper USING and WITH CHECK ownership conditions where needed; do not rely on frontend hiding controls, TO authenticated alone, or user-editable JWT/user metadata as an admin check. If using a view, guard against views bypassing RLS and test public DTO projection. Keep any privileged operation private and narrowly scoped; revoke accidental broad permissions.

Add negative permission tests for two students, an anonymous session and admin. Record exact policies, grants, tests executed, and unresolved issues. Do not loosen RLS to make features work.
```

## Prompt 08 — Supabase Auth: signup, login, logout and reset

**Goal:** Normal authentication only, without extra onboarding.

```text
Implement Supabase email/password Auth using the current documented Next.js server-side session pattern. Build /signup, /login, /forgot-password and /reset-password using our monochrome design system, centered restrained forms, straightforward messages and working form validation.

Signup inputs should be email and password (and confirm password only if helpful). Do NOT ask age, DOB, gender, province, country, school, GPS, legal guardian or verification-by-location. New accounts default to student via trusted server logic; no role selector. Add signout and safe internal next-path redirect handling. Support email verification if configured by the auth provider and document how to configure it without adding custom onboarding steps.

Protect student and admin routes server-side; redirect unauthenticated users to login with safe return destination. Handle bad password, existing email, expired reset link, loading, and success states without leaking account details unnecessarily. Use public/publishable credentials in client only; NEVER expose service role/secret keys in NEXT_PUBLIC variables.

Verify locally with real auth in a safe test environment if configured; otherwise document exactly which credential-dependent tests remain blocked. Test login/logout/session persistence/route protection, run lint/typecheck/build, and update tracker.
```

## Prompt 09 — Private media storage and authorization foundation

**Goal:** Build the secure file pipeline used later by the editor and public pages.

```text
Implement the Supabase Storage foundation from V2 section 9.3. Create a PRIVATE project-media bucket (or equivalent separation) and narrowly scoped, tested access policy. Never use a globally public bucket for draft images or PDFs.

Define stable object key convention: {ownerId}/{projectId}/{revisionId}/{random-id}.{verified-extension}. Only an authenticated student owning a mutable draft may authorize an upload/delete under that draft; admin may inspect submitted files; anonymous users may access ONLY media belonging to an approved current published revision through an authorization-checked short-lived URL or controlled response.

Build typed server helpers for upload authorization, media metadata persistence, approval/validation status, and signed access. Restrict to JPEG/PNG/WebP images (max six, up to 5MB each) and one PDF (up to 15MB) unless existing approved requirements differ. Verify signatures/MIME and sizes server-side; reject SVG/HTML/executables; plan safe PDF checks, metadata removal and quarantine when feasible. Treat old signed URLs as valid until expiry and use short expiries.

Do not add the full uploader UI yet. Add tests proving another student cannot upload/download another user's draft and guests cannot download pending files. No privileged key in client. Document any malware-scanning service not yet configured as a launch blocker, not as a completed security check.
```

---
# PHASE 2 — PUBLIC DISCOVERY AND SCREENSHOT-MATCHED PAGES

## Prompt 10 — Safe public data layer, DTOs, search and counts

**Goal:** One reliable source of published project data for all public screens.

```text
Implement the typed public data/query layer described in V2 sections 7, 10 and 11. Read ONLY projects where publication_state='published', published_revision_id points to that same project's approved revision, and all visible media is accepted. Never select the latest draft by accident.

Create reusable server-only functions or authenticated endpoints for:
- paginated public projects (q, category list, year list, sort, page; default page size 12), total counts and total pages;
- one published project by stable slug including approved sections;
- active categories with real counts of currently published projects;
- authorized cover/media access that does not reveal storage keys;
- public author byline snapshot, not account email/profile private data.

Use search across titles, summaries and tags. Combine text AND (category OR category...) AND (year OR year...). Sort Latest by last_published_at desc plus a stable tie breaker; support Oldest, Title A–Z and optionally Relevance for nonempty search. Parse and validate URL inputs; handle unknown filters/sorts safely.

Use deliberate DTOs rather than returning SELECT * or exposing draft joins. Add meaningful indices or efficient query plan checks. Unit and integration-test: no draft/rejected/unpublished data, accurate category count, pagination, combined filter semantics, and no raw storage keys. Provide local test fixtures only in test/dev scope; never publish fake fixture projects in production.
```

## Prompt 11 — Reusable project card and browse toolbar

**Goal:** Build the repeated components before entire pages.

```text
Implement screenshot-aligned ProjectCard, ProjectGrid, BrowseToolbar, SearchField, CategoryDropdown, SortDropdown, FilterToggle, and FilterSidebar/MobileFilterDrawer. Reference V2 section 2.4 and Main page scrolled.png, Category page.png, Filter.png.

ProjectCard: cropped project cover image at top (~1.9:1); top-right real bookmark button; thin pale border and 6–8px radius; bold real title; 2-line real summary; small pale-grey 'Explore Project' action. Make image, title and action navigate to /projects/[slug]; bookmark event must not navigate. Use an accessible fallback when no photo exists. No card shadows, colored overlays, star ratings or fake counts.

Toolbar: left Filter button; long filled light-grey Search projects... field; category dropdown; Sort: Latest dropdown. On wide desktop, sidebar closed -> 4-column grid; sidebar open -> grey ~280–320px left sidebar, remaining 3-column grid. Sidebar includes Categories + Years checkbox lists, section dividers, Clear all and accessible collapse. Mobile uses a modal/drawer rather than permanently consuming width.

For now bind controls to typed props/URL state and real callback contracts (not alert stubs). Ensure keyboards, labels, responsive overflow, loading states, and query syncing. Document component API, verify appearance in a temporary dev preview or actual page, and run build/typecheck.
```

## Prompt 12 — Homepage to match `Main page.png` and scrolled reference

**Goal:** Implement the defining visual page, NOT a generic marketing landing page.

```text
Implement route / using our real public data layer and reusable components. Open and compare Main page.png AND Main page scrolled.png.

At the top, use the existing restrained navbar. Below, create a centered hero with generous white space and a large bold 2-line headline: 'Explore Ideas That Inspire Innovation.' Use the owner-approved supporting paragraph: 'Discover science fair projects created by students across Zimbabwe. Explore their ideas, learn from their discoveries, and share your own projects to inspire the next generation of innovators.' Buttons: pale-grey 'Get Inspired' -> /discover or projects section, black 'Publish Project' with an arrow -> protected draft creation. Make both buttons real.

Immediately below the hero, render the exact shared browsing toolbar and a compact four-column desktop grid (12 records/page initially). Do NOT insert category icon tiles, statistics, sponsor panels, giant colored sections, featured carousels or testimonials between toolbar and grid. Match card sizing, spacing, cropping and muted styling from screenshot. Homepage should continue as the user scrolls, like the scrolled screenshot.

Query only approved records; use real counts and real titles/covers; when archive is empty, show a clean inviting empty state instead of fake projects. Make hero and grid responsive. Verify desktop screenshot proportions and mobile layout; run lint/typecheck/build and document differences from reference.
```

## Prompt 13 — Discover search, filtering, sorting and pagination

**Goal:** Make the entire browse experience genuinely functional.

```text
Build route /discover from the public data layer and screenshots Main page scrolled.png + Filter.png. Keep the same toolbar, cards, whitespace, borders and proportions as the homepage archive area, without the large homepage hero.

Implement URL-backed state for q, category selections, years, sort and page. Search results update on submit/debounce as appropriate with accessible status messages. Multi-select categories combine using OR; years combine using OR; search AND category AND year; defaults are newest first and page=1. Changing filters resets page to 1. Use database queries, not fetch-all/client-side-only filtering.

Filter button opens the pale-grey desktop sidebar and reduces results from 4 to 3 desktop columns; closes back to 4 without discarding filter state. On mobile it opens an accessible drawer containing the same controls. Category dropdown and sidebar state must stay consistent. Clear all removes optional filters; sort choices Latest, Oldest, Title A-Z. Use real result count, page controls or working Load More; do not render duplicate placeholder rows.

Test direct deep links, reloads, Back/Forward browser navigation, invalid values, search with no results, slow loading and error retry. Report screenshots/screensize comparisons, test results and any issues.
```

## Prompt 14 — Categories index and screenshot-matched category results

**Goal:** Category navigation and per-category archive page.

```text
Implement /categories and /categories/[slug]. Reuse existing navbar, neutral palette, project cards and data layer. The categories index is a missing screen: design it with restrained category tiles or rows using the same soft-grey surfaces; show only active categories and real counts, not bright decorative cards.

For /categories/[slug] use Category page.png as the visual authority: a bold large CENTERED category heading (Biology in the example), light generous spacing, a real 'Showing Projects N' count, familiar BrowseToolbar and dense four-column results grid on desktop. The category remains the page's fixed context even if other filters are cleared. Year and search filter within that category. Handle category slugs not found or inactive with intentional 404/empty behavior.

Make filter/sidebar interactions and responsive behaviour identical to /discover, including the three-column results layout when desktop filter sidebar is open. Confirm no private/under-review projects contribute to counts or tiles. Test known category, empty category, invalid slug, combined year/search, Back/Forward and keyboard interactions.
```

## Prompt 15 — Public project detail page, share and research sections

**Goal:** Visually reproduce `Project detail page.png` while showing actual project content.

```text
Implement /projects/[slug] and match Project detail page.png closely. Use approved current revision DTO only. Desktop above-the-fold content: left column with soft-grey category chip, prominent specific project title, useful real summary, small byline/avatar fallback and compact black Share button; right column with large approved cover photo. Preserve white background and screenshot-like spacing. On mobile, stack information before media.

Below the hero, show wide light-grey stacked horizontal panels: Overview/summary, Objectives, Methodology, Results, Conclusion. Use dark outlined document icon on left and heading/content to right; adjust for the actual V2 fields: include Problem Statement as its own consistent panel or a clearly labeled section. Add optional References and Media/Project Report sections in the same visual language, only when real data exists. Avoid default accordion UI, cards within cards, charts or decorative gradients.

Share: use Web Share API where available or copy the canonical URL with accessible success feedback. Add Report Project action (may connect to the report endpoint later; if not yet available, render a clear disabled state or implement when reports backend exists, NEVER a fake toast). Implement privacy-safe metadata/SEO, not-found behaviour for drafts/unpublished slugs, working authorized gallery/PDF links, skeleton/loading and image fallback.

Test with approved fixture, no-photo approved fixture, missing optional sections, and hidden project. Take/compare desktop screenshot to reference at a similar viewport, then typecheck/build.
```

## Prompt 16 — Bookmark interactions and saved projects

**Goal:** Make screenshot bookmark icons functional with minimal extra complexity.

```text
Implement saved_projects end to end and route /dashboard/saved using existing RLS and public DTOs. Bookmark icons on home, Discover and category cards must work; optionally add Save button on public project detail using the same state.

Guest click: route to /login with a validated return destination; browsing never requires login. Authenticated click: atomically insert or delete (user_id, project_id) and reflect saved state optimistically only with rollback on failure. Prevent duplicate rows and rapid-click races. Screen reader labels say Save project or Remove saved project; filled icon means saved. Saving does not change project publication or create public social counts.

Saved page: display exactly the same ProjectCard design for saved projects that REMAIN published. If a project is unpublished after being saved, hide its details and protected media; do not leak it through this page or an API. Provide useful empty state encouraging discovery and a route back to /discover.

Fetch saved flags efficiently for 12+ cards (avoid one query per card), enforce ownership on the server/RLS, test save, unsave, logout/login persistence, guest flow, unpublished saved item, and cross-user isolation.
```

---

# PHASE 3 — STUDENT DASHBOARD AND PROJECT PUBLISHING

## Prompt 17 — Student dashboard and My Projects

**Goal:** A student-owned work area that looks like part of the same site.

```text
Implement /dashboard as an authenticated student's My Projects hub. This screen is inferred, so continue the screenshots' design system: white background, modest black headings, light-grey form/panel surfaces, thin dividers, simple rows/cards and restrained buttons. No analytics chart, purple sidebar or enterprise dashboard theme.

Add prominent 'Create Project' action, a basic summary of My Projects / Published / Pending Review where actual data supports it, and a list/grid of the authenticated user's projects. Each row/card includes current title, completion year/category if known, updated date, publication state and most relevant revision status; display sensible draft placeholder when title is empty.

Provide status labels: Draft, In Review, Changes Requested, Published, Rejected, Unpublished. Actions must be state-aware: Continue Editing for draft, View Submitted Version while pending, Read Feedback/Create Revision for returned, View Public Page/Create Update for published. Provide Saved Projects link/tab and empty state.

Data is strictly owner-scoped. A student must not infer someone else's private project through UUIDs or status URLs. Test authenticated vs guest route access, empty account, projects in each state, and dashboard responsive layout.
```

## Prompt 18 — Four-step editor: Overview and Research with persistent drafts

**Goal:** A real, resumable writing experience with simple fields.

```text
Implement /dashboard/projects/new and /dashboard/projects/[id]/edit using the V2 four-step flow: 1 Overview, 2 Research, 3 Media, 4 Review. The interface must follow screenshot language: white page, minimalist step indicators, grey filled inputs, plain labels, gentle borders, black primary buttons and neutral secondary actions.

Overview step: Title (8–120 chars on final submission), Category (select active), Completion Year, Summary (50–600 chars). Research step: Problem Statement, Objectives, Methodology, Results, Conclusion, with optional References and up to five tags. Student can SAVE an incomplete draft and resume later; validations for final submission must not block initial empty draft creation.

Implement typed form validation both client-side and server-side; on field errors preserve entered data and show focused error summary/inline message. Implement explicit Save Draft and step navigation, unsaved-change protection, reliable saving during intermittent connections, and keyboard-friendly text areas. Persist to exactly one owned mutable draft revision. Do not allow directly editing pending/approved snapshots or altering project.owner_id/publication_state.

New project route creates an authorized draft and navigates to edit; repeated clicks must not accidentally create duplicates. Test save/refresh/resume, multi-step state, invalid required fields, and cross-student edits. Media and final submission can be placeholders only temporarily, clearly flagged in tracker until Prompt 19/20; do not fake success.
```

## Prompt 19 — Media step: working images and optional PDF

**Goal:** Build the missing Media screen in the same design language.

```text
Implement the editor's Media step (`/dashboard/projects/[id]/edit?step=media`) end to end. Reference V2 section 5 S05 and the design tokens, not a generic huge upload dashboard.

Layout: clearly labeled 'Project Cover Image' dropzone with current preview and Change/Remove, a simple grid of 'Additional Project Images' with thumbnails/reorder/delete/captions or alt text, and optional 'Project Report (PDF)' section with filename and file-size display. Use grey dashed or subtle-bordered dropzones on white, normal file-picker fallback, black/grey buttons and helpful size guidance.

Limits: max six images (including cover), JPEG/PNG/WebP up to 5MB each; one PDF up to 15MB. Only files attached to the current owned draft may be modified. Implement actual upload progress, loading, failure/retry, optimistic previews with cleanup, safe deletion, validated metadata and cover selection. No unsupported video/social media embed requirement. Use PRIVATE Supabase Storage and authorized access helper from Prompt 09.

If content scanning/metadata sanitation is not implemented, mark it as a clearly documented blocker and do not claim files are safe. Test invalid types, oversize, max count, failed upload, page refresh, deleting/reordering media, missing cover, unauthorized access. Do not use a fake local object URL as the sole persisted reference.
```

## Prompt 20 — Student project preview and submit-for-review

**Goal:** Convert a draft into a frozen moderation submission.

```text
Implement /dashboard/projects/[id]/preview and the submit action. Preview must reuse the actual public ProjectDetail composition (two-column hero + grey research sections) but show an obvious private Draft Preview indicator and never expose it publicly.

Show final submission checklist: valid title/category/year/summary, meaningful research fields, accepted media statuses, author display preference, originality/credit assertion. Images/PDF remain optional if V2 defines them so. Perform validation again on the server, not just in browser. Show a clear confirm submission action with a review expectation; handle failures and prevent double submission.

On Submit, atomically set the OWNED mutable draft to pending_review, record submitted_at/originality_attested_at, preserve immutable snapshot, and write audit event. If a project has already published revision, its public pointer must NOT change on submission. Submitted content becomes read-only to student until a new revision flow is used.

Build confirmation/status redirect and error handling. Test incomplete draft rejection, successful submission, double clicks/parallel requests, another user's ID, no accepted media where media is attached, and public invisibility while review is pending. Report DB transition verification.
```

## Prompt 21 — Project status, admin feedback and version updates

**Goal:** Complete the student's revision lifecycle.

```text
Implement `/dashboard/projects/[id]` as the student's private project-status and feedback page. Show current public status and latest revision status separately; do not conflate 'published project' with 'pending updated revision'. Display submitted date, approval/rejection/changes-requested result, moderated feedback text where applicable, and clear next actions.

Implement 'Create Updated Version' or 'Revise and Resubmit' that clones the appropriate prior revision into NEW mutable draft with incremented revision_no, preserving project ID and stable slug. Do not overwrite submitted/approved content; ensure no multiple conflicting active in-review revisions. The student can edit the new draft and submit it normally. Make feedback available only to its owner/admin.

Case matrix:
- draft -> Continue Editing;
- pending_review -> read-only status;
- changes_requested -> create corrected draft using feedback;
- rejected -> reason shown; project not published unless an older revision was already live;
- approved/published -> link to public version and create update;
- unpublished -> not visible publicly; show status and safe next step.

Test update-while-published: old approved text/media stays publicly visible until admin approves the new revision. Test concurrent and repeated create-revision requests, unauthorized access, and status after refresh.
```

## Prompt 22 — Student account settings and navigation closure

**Goal:** Finish student-only account details without scope expansion.

```text
Implement `/settings` using minimal form design consistent with all screenshots. Allow signed-in student to update an optional public display name/pseudonym and manage password via documented Supabase auth flow. Include signout and routes back to Dashboard and Saved Projects. Do not display or require home address, country, province, age, DOB, guardian fields, or school profile.

Ensure updating display name does not mutate role/admin claims or retroactively rewrite approved project author bylines; published revisions keep their approved author-byline snapshot. Prevent improper profile mutation and handle validation/errors. Optionally include a basic request-for-account/data-removal contact workflow if the privacy policy requires it; don't implement complex account deletion silently.

Ensure every navigation item in public navbar/student dashboard leads somewhere meaningful. Test unauthenticated redirects, profile update persistence, authorization, responsive form, and logout.
```

---
# PHASE 4 — ADMINISTRATOR MODERATION AND CONTENT MANAGEMENT

## Prompt 23 — Admin dashboard shell and review queue

**Goal:** A practical moderation workbench, not a complex analytics suite.

```text
Implement `/admin/reviews` and a compact admin navigation area that uses the app's exact typography, borders, white/light-grey surfaces and black CTA conventions. No heavy charts, oversized sidebar or unrelated admin modules.

Server-side guard: only trusted administrator accounts can enter this route or query queue data. List actual pending_review revisions with project title, category, student display label where permitted, submission timestamp, prior publication state (new vs update) and direct Review action. Sort oldest pending first, paginate, and provide search/filter by review status or category if useful. Show real total pending count, no screenshot placeholder numbers.

Build an accessible table on large screens and simple stacked rows on small screens, with sensible empty/loading/error states. Make queue records refresh after decisions. Do not let a student visit the page by manually entering URL or calling its API. Never implement an admin signup or role dropdown.

Test: guest/student denied; admin allowed; queue excludes already decided revisions; correct status/time ordering; paging; responsive view. Record actual test commands and outcomes.
```

## Prompt 24 — Admin review detail and atomic decisions

**Goal:** Complete the most security-sensitive product action.

```text
Implement `/admin/reviews/[revisionId]` with read-only rendering of the submitted project's exact immutable snapshot and authorized images/PDFs. Reuse public ProjectDetail components where possible; add a restrained right/bottom review panel with actions: Approve, Request Changes, Reject.

Approve is allowed only for a still-pending revision with valid same-project pointer relationship, accepted media status, and valid content. In ONE DATABASE TRANSACTION: record append-only moderation_review, set revision status approved, update projects.published_revision_id/publication_state, preserve first_published_at and update last_published_at, and add an audit event. Ensure race safety and idempotent/detectable concurrent approvals.

Request Changes and Reject require an actionable nonempty feedback reason. These decisions record review and change ONLY that revision's status; they must NOT remove or replace a prior approved public revision. Do not modify student-submitted text. Return clear success/409 conflict messages; require confirmation before consequential decisions.

Only admins can execute decision endpoint, regardless of UI visibility. Add automated tests for duplicate decision, parallel admins, feedback validation, unauthorized student, existing published version and invalid upload. Verify public archive only changes on approval and index/category counts update appropriately.
```

## Prompt 25 — Admin category management

**Goal:** Maintain discovery categories without breaking old projects.

```text
Implement `/admin/categories` to manage the eight seeded categories and future additions. Use restrained light-grey rows/panels from the design system. Show name, description, slug, display order, active status, published-project count and Edit/Deactivate actions.

Only admins may create, rename, reorder or deactivate categories. Validate case-insensitive unique names and stable unique slugs. Existing project revisions must remain historically valid when category is deactivated. Deactivated categories disappear from new-submission choices but old published project pages should remain safe/readable; document consistent behavior for category listing/direct URL. Avoid hard-deleting categories referenced by projects. Changes should update public category browsing and filters without manual code edits.

Test no access for students, duplicate slug/name, project references, public counts, and mobile management layout. Add audit events for privileged changes and update progress.
```

## Prompt 26 — Project reports, unpublication and audit trail

**Goal:** Close the post-publication moderation loop.

```text
Finish guest-facing Report Project flow and admin `/admin/reports` plus `/admin/projects`. On public project detail provide a small, accessible 'Report project' action: open an understated dialog/form with reason (privacy, copyright, unsafe, spam, other) and optional details. Validate and rate limit submissions; abuse controls may use CAPTCHA as necessary. No auth is required for a genuine guest report if supported by the app; avoid exposing reporter private information.

Admin Reports screen shows incoming reports and their status, with enough safe detail to review, resolve/dismiss, and inspect the linked public project. Admin Published Projects page allows searching published projects and a confirm-with-reason 'Unpublish' action. Unpublishing must immediately exclude the project from public queries, category counts, search, bookmark feeds, project detail and new media-access requests. Existing short-lived URLs may remain usable until expiry; keep expiries short and document this tradeoff.

Record decisions in audit_events. Preserve private revision and review history, do not hard-delete projects as an unpublish shortcut, and do not expose reporting identities to students. Ensure admin role check on every endpoint. Test report spam validation, unpublish, saved-project hiding, old direct URL denial, old media-access route denial, and access control.
```

---

# PHASE 5 — INFORMATION PAGES, RESPONSIVENESS, ACCESSIBILITY & SEO

## Prompt 27 — About, Guidelines, Privacy, Terms and 404/error screens

**Goal:** Complete all visible navigation and essential informational pages.

```text
Implement /about, /guidelines, /privacy, /terms and standard not-found/error states, staying within the same white/black/light-grey editorial design (comfortable reading width, no heavy illustrations or unnecessary marketing blocks).

About explains the Zimbabwe-first archive mission: help students discover past science fair projects and preserve their own work. Guidelines explain acceptable science project submissions, required research sections, originality/credit, permitted media, no personal information in public PDFs/images, and admin approval. Privacy/Terms should use honest draft language and clear 'owner/legal review required before public launch' markings where facts are unknown; do not fabricate a company address, support email, governing-law clause, retention promise or contact details. Use config/TODO placeholders only for owner-specific legal facts and surface them prominently in launch checklist.

Make `More` menu and footer links functional. Add good metadata and keyboard-friendly links; ensure 404 for invalid project/category and error boundaries for transient failures. Do not add age/guardian/location collection flows in these screens. Run route smoke tests and report outstanding policy approvals.
```

## Prompt 28 — Responsive fidelity and mobile interactions

**Goal:** The screenshot design must adapt correctly, not simply shrink.

```text
Run a comprehensive responsive pass on ALL routes with screenshot fidelity as the desktop anchor. Compare at desktop widths approximately 1440px/1280px, tablet ~768px and narrow mobile ~375px. Do not treat these as the only widths; catch intermediate breakpoints and zoom.

Homepage: centered headline and buttons should wrap gracefully, toolbar never horizontally overflows, mobile shows compact grid (one column on narrow screens, two where cards remain readable). Discover/category: closed filter grid four columns on wide desktop; open desktop sidebar ~280–320px plus THREE columns; at narrower widths use overlay drawer, not squeezing cards into unreadable widths. Project detail: two-column hero becomes a one-column flow, content sections stay roomy with document icon/heading, images properly cropped.

Auth, dashboard, student editor/media step, preview, Saved and admin queue must use matching minimal components and accessible touch targets. Fix focus trapping/restoration for dialogs/drawers, no horizontal scrolling, no tiny controls, and reduced-motion preferences. Document before/after notable layout differences; run mobile navigation/filters/editor manual or automated checks and build.
```

## Prompt 29 — Accessibility and full UI state audit

**Goal:** Every meaningful interaction can be used without a mouse.

```text
Perform an accessibility audit against WCAG 2.2 AA intentions across all core pages and workflows. Fix semantic headings, form label association, descriptive validation errors, contrast, accessible buttons, screen-reader icon names, link destination clarity, focus-visible styles, dialog/drawer keyboard operation, Escape handling and screen-reader announcements after search/save/status mutations. Ensure clickable card/bookmark event separation and targets that work on touch.

Audit and implement these states wherever relevant: initial loading, skeleton, empty archive, empty category, no search matches, empty saved list, dashboard with no projects, upload progress/failure/retry, expired login/reset session, permission denied, server error/retry, submitting pending, review decision pending/conflict, missing/unpublished project, failed image fallback, offline/intermittent network message.

Do not use a generic spinner forever or nonfunctional decorative controls. If automation is available, run axe/playwright checks; also perform manual keyboard walkthrough and summarize failures/fixes. Preserve design-system restraint, rerun typecheck/lint/build.
```

## Prompt 29A — Illos and beUI reference-led design integration

**Goal:** Carry the owner's 1 November 2026 visual direction through the working archive without changing its product contract.

```text
Read docs/REFERENCE_DESIGN_STUDY.md and the updated docs/DESIGN_IMPLEMENTATION_PLAN.md. Use the public Illos and beUI Pro pages as references for typography, surfaces, purposeful motion, illustrations, form hierarchy, upload feedback, empty states, search and review density. Do not copy access-controlled premium source or import demo content. Preserve V2 routes, data model, approved published-pointer reads, owner/admin authorization, bookmarks, private media and moderation rules.

Work in small reviewable passes: (1) shared palette, type, motion tokens, header/hero/cards; (2) auth, editor steps, uploads and empty/error states; (3) student/admin lists, review detail, settings and public reading pages; (4) responsive, keyboard, reduced-motion and performance verification. Keep four desktop cards with filters closed and three beside an open filter sidebar. Any success state must follow persisted success. Update docs/IMPLEMENTATION_PROGRESS.md after each pass with exact files, checks, visual evidence and gaps. Do not advance past a failed required gate.
```

## Prompt 30 — SEO and performance for the public archive

**Goal:** Fast public browsing that works well on mobile connections.

```text
Optimize the public archive after the reference-led design pass. Implement stable document titles/descriptions, canonical URLs, Open Graph image when a safe approved cover exists, structured sitemap for ONLY currently public project/category routes, and robots/indexing rules that keep dashboard/admin/draft/private previews nonindexable. Avoid indexing login reset tokens or private signed file routes.

Ensure public project list/filter/category queries paginate on server; avoid N+1 bookmark and media queries; optimize images through appropriate Next.js image handling with authorized URLs and fallbacks. Tune layout shifts, font loading, client bundle size and caching according to private/public visibility. Never permanently cache unpublished content or expose signed URLs longer than authorized. Support meaningful loading and error states and a performant mobile toolbar/filter drawer.

Measure build size and at least representative Lighthouse/Web Vitals where tools are available; report baseline, changes and unresolved bottlenecks. Do not assert scores you did not measure or add complex infrastructure solely for vanity metrics.
```

---

# PHASE 6 — AUTOMATED TESTING, SECURITY AND SCREENSHOT COMPARISON

## Prompt 31 — Unit tests for domains, filters and validation

**Goal:** Make key business rules executable and regression-safe.

```text
Create/extend unit tests using the project's installed testing framework (or add a lightweight suitable framework). Focus on: project title/category/year/summary/required section validation; draft save vs final submission rules; URL query parsing; multi-category and multi-year filter combination; deterministic sort tie breakers; page bounds; safe internal redirects; slug generation/collision logic; role checks; bookmark toggle/idempotency; project/revision status label mapping; media count/type/size validation.

Prefer testing pure functions and schema validators independently of live database credentials. Ensure tests reflect V2 rather than implementation shortcuts. Add edge cases: malformed UUIDs, empty inputs, duplicate request, unknown category, current-year boundary, special characters, long text and malicious markup rendered safely.

Run the tests and report actual counts/pass/fail. Do not 'fix' test failures by removing assertions or replacing functionality with mocks that never exercise the rule. Update tracker.
```

## Prompt 32 — Database integration and authorization tests

**Goal:** Prove ownership and public approval isolation.

```text
Implement integration tests against a CONFIRMED safe local/test Supabase/PostgreSQL environment with distinct identities: Guest, Student A, Student B, Admin. Document safe test database setup/cleanup. Tests must verify:
- student A owns a draft and B cannot SELECT/update its data or file metadata;
- guest cannot read any draft/pending/rejected revisions or admin feedback;
- a fresh signup cannot set role=admin or mutate publication_state;
- published list/count/search returns approved-current revisions only;
- new submitted version remains private while old approved version stays public;
- only admin can review/approve/unpublish and all changes are atomic;
- bookmark insert/delete restricted to the owner and saved unpublished items reveal no content;
- storage policy blocks wrong-owner uploads and unauthorized downloads;
- audit and moderation rows cannot be forged by student clients.

Run migrations in test environment and verify constraints/indexes as well as RLS. Cover both public HTTP paths and direct database/Data API attack paths where accessible. NEVER run destructive reset or integration fixture cleanup against production. Report tested policies, exact setup, command outputs and blockers.
```

## Prompt 33 — End-to-end browser tests for real user journeys

**Goal:** Demonstrate that the application works from end to end.

```text
Add Playwright (or existing browser test framework) tests for the complete user journeys using seeded TEST-ONLY records and test accounts, no production data:
1. Guest homepage -> Discover -> search -> filter -> category -> project detail.
2. Desktop Filter button produces 4-column closed / 3-column open grid without losing selected filters; category page Clear filters retains category scope.
3. Guest bookmark leads to login; student save/unsave persists and Saved Projects works.
4. Signup/login/logout/password reset paths as supported by test Auth environment.
5. Student creates a draft, saves, reloads, finishes Overview/Research, uploads image and PDF, previews and submits.
6. Admin sees submission and approves it; public browse/category/search/detail immediately show approved version.
7. Admin requests corrections; student sees feedback, creates revised draft and resubmits.
8. Student updates published project; old public content remains unchanged until new approval.
9. Admin unpublishes project; public detail/search/old media-access requests no longer show it.
10. Attempted cross-user draft edit/URL guessing is denied; mobile nav/filter/editor works.

If external services are unavailable, document test setup and mark skipped tests truthfully. Do not replace E2E checks with a bunch of static UI assertions. Run tests and report actual results, screenshots/traces of failures, fixes and remaining gaps.
```

## Prompt 34 — Reference-led visual comparison and targeted fixes

**Goal:** Verify the archive's information structure against the five PNGs and its updated visual language against the Illos/beUI study.

```text
Open the original five PNGs in design-references/, read docs/REFERENCE_DESIGN_STUDY.md, and capture current app screenshots at comparable viewports and scroll positions. Compare EACH relevant page, then fix structural differences in order of user impact. The owner's 1 November visual direction supersedes monochrome, centered-hero and grey/black-only styling requirements while retaining the archive behavior and responsive grid.

Reference checklist:
A. Main page.png — navbar, hero-to-toolbar flow, toolbar position, 4-col grid. Evaluate the new split hero and accent palette against the updated design study.
B. Main page scrolled.png — browsing toolbar followed directly by dense repeated card grid.
C. Category page.png — centered heading, real count, toolbar/grid spacing and 4-col layout.
D. Filter.png — fixed-feeling pale-grey sidebar, grouped checkbox sections, clear-all, toolbar shifted right, 3-col grid.
E. Project detail page.png — category, byline/share, real media and readable research sections; verify the current editorial reading layout serves the same information.

Assess margins, widths, type scale, image aspect/crop, card heights, borders, controls, grid gaps, section vertical rhythm, breakpoint behavior, keyboard states and reduced motion. Screenshots contain duplicated placeholder content; DO NOT copy fake titles, fake counts or inaccurate scientific text. Replace them with real public records / neutral development fixtures.

Avoid changing the underlying app's data/business logic merely to achieve a screenshot match. Save comparison images only as development artifacts if useful, report what changed, list any remaining notable visual deviations and rerun regression checks.
```

## Prompt 35 — Holistic threat-model and secure-code review

**Goal:** Catch authorization and file-handling bugs before deployment.

```text
Conduct a security-focused code review of the working application and its Supabase migrations/policies. Inspect critical trust boundaries: auth server/client, admin promotion, row-level policies, update WITH CHECK clauses, role spoofing via editable JWT metadata, SECURITY DEFINER scope/grants, views/RLS, owner_id mutations, dynamic SQL, safe redirect validation, CSRF mitigation appropriate to framework, file signatures/path access, PDF handling, signed URL leakage/TTL, HTML injection, rate limiting, and secrets/environment exposure.

Run supported dependency checks and Supabase advisors if configured and available (discover actual tool syntax); do not claim tools ran when absent. Verify guests see only approved current content and unpublishing revokes NEW access; document limitations of already issued signed URLs. Identify vulnerabilities by severity, exact file/path, reproducer and smallest safe fix.

Fix confirmed security issues without disabling authentication, RLS or validation. Re-run security-relevant integration/E2E tests and report remaining risks, especially owner/legal review needed before public accounts and user-uploaded PDFs launch. Never expose production secrets or reset production data.
```

---

# PHASE 7 — DEPLOYMENT PREPARATION AND FINAL DELIVERY

## Prompt 36 — README, development setup and deployment checklist

**Goal:** Make the implementation reproducible for another developer and ready for controlled launch.

```text
Prepare the repository for a safe staging deployment. Update README.md with product overview, source-of-truth references, prerequisites, exact package manager commands, `.env.example` variable descriptions, Supabase project setup, Auth redirect URLs, migrations/seed workflow, Storage bucket and RLS setup, admin bootstrap without user-self-elevation, how to run dev/test/build/lint, reference screenshot locations and known limitations.

Document a staging deployment checklist including no real secrets in source, migrations applied and verified in staging, test accounts, password reset flow, file upload capacity, privacy/terms owner review, monitoring, backup strategy, safe rollback plan, no fake public seed projects and URL/SEO verification. Include how to promote an admin using trusted/manual tooling only and how to verify standard registration gives only student role.

If deployment target is Vercel or equivalent, produce environment/callback/config guidance but DO NOT deploy, purchase resources, change DNS, connect paid services or modify a live Supabase project without explicit user approval. Provide exact commands verified from this repository; no guessed scripts. Run full available checks and track blockers.
```

## Prompt 37 — Final launch gate and completion report

**Goal:** Determine honestly whether the MVP is complete.

```text
Perform a final complete audit against ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md and all five screenshots. Inspect docs/IMPLEMENTATION_PROGRESS.md and repository status. Run every available non-destructive quality command: formatting/lint, TypeScript, unit tests, database integration tests (safe test env only), E2E flows, production build, basic accessibility and current UI screenshot capture where tools allow.

Produce a traceable final report:
1. Screen-by-screen route matrix: implemented/functional/tested status and evidence.
2. Feature matrix: guest discovery, category/year search/filter/sort, project details, bookmark, standard Auth, dashboard, draft, images/PDF, submission, feedback/revisions, admin approval/categories/reports/unpublication.
3. Security proof matrix: public approved-only, student ownership, admin-only transitions, RLS, private media.
4. Which screenshot designs match; remaining visual deviations.
5. Actual test commands and results, failures/skips and why.
6. Exact human setup needed for Supabase, email, storage, policy review, hosting and admin credentials.
7. Known open bugs ranked by release severity.
8. Clear declaration: 'MVP launch-ready' or 'Not yet launch-ready', with concrete blockers; no exaggerated claims.

Fix only small straightforward final regressions now; larger gaps should become explicit next tasks rather than an uncontrolled last-minute rewrite. Do not deploy or touch production without authorization.
```

---
# REUSABLE PROMPTS — USE WHEN SOMETHING GOES WRONG

These are **not mandatory chronological build steps**. Use the one that matches the problem. They deliberately reinforce verification and discourage Codex from hiding bugs with superficial changes.

## R1 — Resume a fresh Codex session without repeating work

```text
We are continuing implementation of Zim Science Projects Archive in this existing repository.

Read AGENTS.md, ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md, CODEX_IMPLEMENTATION_PROMPTS.md and docs/IMPLEMENTATION_PROGRESS.md. Inspect actual git status and relevant code; do not assume prior conversation context or make up progress. The five design-references PNGs remain the visual authority.

Summarize what is verified complete, what is partial, what is blocked, and the NEXT single numbered prompt/milestone. Confirm the test commands from the repository. Then implement ONLY that next step if its prerequisites are met. Preserve working code. Report files changed, tests run, results and blockers. Do not run destructive database commands or deploy.
```

## R2 — Investigate and fix a failing milestone

```text
The last step is not passing. Diagnose the ROOT CAUSE rather than changing requirements to make tests pass.

Failure details:
[PASTE EXACT ERROR LOG / SCREENSHOT / TEST OUTPUT HERE]

Re-read the relevant section of ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md and inspect the actual source plus environment. Reproduce the bug, identify likely cause and scope, make the smallest correct fix, then re-run the failing check AND related regression checks. Never disable RLS, weaken assertions, expose secrets, comment out broken features, replace a database call with fake data, or bypass type checking just to achieve green status. If blocked by missing credentials/services, tell me exactly what manual setup is required.

Report: cause, files changed, commands/result and any remaining issue.
```

## R3 — Make a specific page closer to its screenshot

```text
Improve visual fidelity of [ROUTE OR COMPONENT] against design-references/[SCREENSHOT FILE NAME]. Inspect both actual image and current rendered page. Explain the top five observable mismatches involving hierarchy, spacing, typography, relative widths, images, control shape, grid and color. Fix them using the existing shared design system; do not rewrite unrelated routes or break functionality.

Preserve the simple white, black and pale-grey design. Do not use screenshot as background or copy placeholder project data. Check desktop and mobile, record screenshot comparison and run relevant tests/typecheck/build. Report which mismatches were fixed and which remain.
```

## R4 — Verify that a feature really persists to Supabase

```text
Audit the implementation of [FEATURE] for real persistence and safe authorization.

Trace the UI interaction through validation, server handler/action, authenticated identity, RLS/database/storage operation, response and UI refresh. Explicitly identify any fake data, mock-only production code, optimistic state without rollback, missing error handling, or weak ownership checks. Exercise success, validation failure, forbidden access, reload and concurrency where applicable. Fix issues safely and add regression tests. Give the exact tables and routes touched and actual commands/results; do not claim it works based only on a button changing appearance.
```

## R5 — Pre-commit review/checkpoint

```text
Review the current git diff before committing. Compare against the current numbered prompt and V2 requirements. Look for accidental generated artifacts, screenshot images used as backgrounds, huge unrelated rewrites, secrets, untyped any, unnecessary dependencies, broken routes, missing tests, insecure policies, unreviewed migrations and placeholder public records.

Run the relevant available checks. Fix small issues; report all changes and blockers. Propose a concise commit message based on verified work. Do not commit or push without my explicit instruction if the environment's workflow requires approval; never push production migrations automatically.
```

## R6 — Have Codex produce a manual tester's checklist

```text
Generate docs/MANUAL_QA_CHECKLIST.md based on the actual routes and implemented behavior, V2 spec and five screenshots. Give exact actions, prerequisites/test accounts, expected visible outcomes and failure indicators for desktop and mobile. Cover browse/search/filter/sort, categories, project detail, bookmark, login/reset, draft save, media, submission, admin approval/rejection, revisions, unpublication, forbidden access and status messaging. Make checkboxes markable and put credential/permission-dependent tests in a separate setup section. Do not claim a check passed; this is a runbook for a human tester.
```

## R7 — Fix an inaccessible third-party service or missing secret

```text
We have an environment blocker: [EXPLAIN BLOCKER].

Inspect current setup and identify precisely which credentials, callback URLs, database roles, Storage buckets, webhooks or external service settings are required, without asking me to paste secrets in chat. Provide safe dashboard or `.env.local` setup instructions and a verification command. Do not invent successful external connectivity; do not switch to insecure public storage or hard-code service-role credentials. Continue with any independent work possible, mark integration tests blocked and stop before actions requiring unavailable permissions.
```

## R8 — Ask Codex to implement a single missing UI screen only

```text
Implement the missing [SCREEN NAME / ROUTE] without redesigning the rest of the app. Read V2 sections 1–5, existing shared components and the five references. Infer this screen from the white, black, grey minimalist design; no new color palette or complex dashboard aesthetic.

Use real data and wired behavior from established domain services. List user actions, form fields, states, permissions, loading/empty/error behavior and responsive adaptations. Implement it, add appropriate tests, run typecheck/lint/build and report results. Preserve routes/components already matching screenshots.
```

## R9 — Reduce complexity without cutting MVP functionality

```text
Review [COMPONENT/FEATURE] for avoidable complexity and divergence from the MVP. Simplify excessive abstractions, duplicated code, unused packages, nonessential animations or unrelated features. DO NOT remove required behavior: public discovery, genuine search/filters, student drafts and uploads, review/publish flow, bookmarks, access checks, responsive screenshot fidelity. Explain what is simplified, why functionality remains equivalent, and which regression tests prove it.
```

## R10 — Prepare an exact implementation handoff for another developer

```text
Write docs/DEVELOPER_HANDOFF.md based only on the current repository. Include architecture diagram in Markdown/Mermaid, exact folder map, entry points for public queries/auth/drafts/approval/storage, all nine tables and their migration filenames, key RLS rules, current milestone and tests, setup instructions, manual admin bootstrap procedure, known blockers, screenshot reference paths, and next three tasks. Avoid claiming deployment or verification that never occurred. Do not expose real keys or personally identifiable user data.
```

---

# RECOMMENDED EXECUTION GROUPING

Do not assume one Codex conversation can safely finish the whole application. Treat the checkpoints as reliable handoff boundaries:

| Checkpoint | Run prompts | Must be working before continuing |
|---|---|---|
| Repository prepared | 00–02 | Audit complete, screenshot references read, plan and tracker exist. |
| Foundation secure | 03–09 | App builds; migrations and RLS verified in test env; Auth and private storage foundations protected. |
| Public archive complete | 10–16 | Homepage/Discover/Category/Detail visually faithful; published-only queries; filters and bookmarks work. |
| Student publishing complete | 17–22 | Student can register, create/save draft, attach media, preview/submit, see status and create an update. |
| Moderation complete | 23–26 | Admin can approve/request changes/reject, manage categories/reports and unpublish; proper audit/history. |
| Quality complete | 27–35 | Supporting pages, responsive/a11y/SEO work; security, integration/E2E and five-image visual checks run. |
| Release prepared | 36–37 | Exact README/setup, safe deploy checklist and honest launch-readiness report. |

**Suggested effort management:** prompts 06–09 (schema/security/auth/storage), 18–21 (drafts/media/revisions), and 24–26 (admin decisions/unpublication) are higher-risk. Give Codex dedicated turns to implement and verify each. If something blocks progress, use the R prompts instead of skipping and building dependent features on unsafe assumptions.

## A short prompt to give Codex after every numbered implementation task

If Codex gives an ambiguous response, append:

```text
Before we continue, give me a completion report for this step:
- Exact files created/edited
- What works when used in the app (not just visual appearance)
- Which commands/tests YOU ACTUALLY ran and their output/pass/fail status
- Screenshots or described visual comparison if UI changed
- Security/ownership implications
- Environment/manual setup needed from me
- Remaining issues and whether this prompt's exit criteria are truly met
- Update docs/IMPLEMENTATION_PROGRESS.md accordingly
Do not advance to the next prompt until this step is verified.
```

## If Codex wants to skip a prompt because the feature already exists

That is fine **only if** it verifies the specific acceptance criteria and documents the evidence. Reworking functional, tested code without need increases regression risk. Conversely, a nice-looking mock is **not** a completed feature.

## Overall definition of done

The project is complete at MVP scope when a guest can browse/search/filter/read approved student projects in a screenshot-faithful layout; a student can register normally, draft and submit their project, add authorized images/PDFs and view feedback; an admin can safely approve and unpublish; bookmarks work; forbidden users cannot access drafts, moderation records or private media; mobile and keyboard interaction work; and the tested repository can be configured and deployed by following its README.

**Remember:** The owner explicitly chose *no location capture* and *no age verification/guardian-consent product workflow* for the MVP. Keep those exclusions in the UI/build scope while documenting that real-world legal/policy review is a separate launch prerequisite.

---

**End of Codex Prompt Playbook · 38 sequential prompts (00–37) + 10 reusable prompts (R1–R10).**
