# Implementation progress

Source of truth: [`ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md`](../ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md). Follow numbered steps in [`CODEX_IMPLEMENTATION_PROMPTS.md`](../CODEX_IMPLEMENTATION_PROMPTS.md). This tracker records evidence, not planned features as completed features.

**Status vocabulary:** `not started` · `in progress` · `verified` · `blocked`. Mark a milestone `verified` only when its deliverables and relevant tests have evidence below. `blocked` requires a concrete dependency or failure and a next action.

| V2 milestone | Prompt range | Status | Current evidence |
| --- | --- | --- | --- |
| 0. Repository audit and reference inventory | 00–02 | verified | Prompt 00 audit recorded; Prompt 01 tracker/instructions and Prompt 02 visual plan documented. |
| 1. Foundation, schema, Auth, security | 03–09 | in progress | Prompt 03 foundation builds and starts locally; schema/Auth/security prompts remain. |
| 2. Public screenshot-aligned pages | 10–15 | not started | — |
| 3. Student creation and bookmarks | 16–22 | not started | — |
| 4. Moderation and safety | 23–26 | not started | — |
| 5. Quality, tests, documentation, release preparation | 27–37 | not started | — |

## Milestone 0 — audit and design preparation

**Status:** verified

- [x] Prompt 00: inventory framework, source, dependencies, env, migrations, tests, routes, and existing behavior; record a safe plan.
- [x] Prompt 01: add durable repository instructions and this tracker.
- [x] Prompt 02: inspect all five PNGs directly and write `docs/DESIGN_IMPLEMENTATION_PLAN.md` with layout, responsive, and accessibility rules.
- [x] Verify file inventory and reference image availability; review documentation against V2 and the prompt playbook.

**Evidence:** On 21 October 2026, repository listing showed the V2 spec, prompt playbook, and all five PNGs at the documented paths. No app source, package manifest, lockfile, migrations, or tests were present. A prior `python3` documentation check passed for all five image paths, nine table names, six milestone headings, and four status labels. Prompt 02: directly viewed all five original PNGs (1506/1512px wide), read V2 sections 1–5 and the matching playbook prompt, and wrote `docs/DESIGN_IMPLEMENTATION_PLAN.md`. Prompt 00: inspected `rg --files`, `ls -la`, `git status --short`, git history (no commits), and available Node/npm/pnpm/yarn commands; recorded inventory, gaps, and sequence in `docs/REPOSITORY_AUDIT.md`. This was documentation review, not a browser screenshot comparison; no app behavior was tested at Prompt 00.

## Milestone 1 — foundation, schema, Auth, security

**Status:** in progress

- [x] Create the Next.js App Router, strict TypeScript, Tailwind foundation and safe environment example.
- [ ] Implement nine-table migrations, constraints, indexes, category seed, RLS, and private Storage policies.
- [ ] Implement email/password auth, recovery, student default role, and privileged admin bootstrap.
- [ ] Verify install, type check, lint, build, fresh migrations, Auth flows, cross-user denial, admin denial, and private media access in a test environment.

**Prompt 03 status: verified (21 October 2026).** npm was selected because no package manager or manifest existed. Exact versions are pinned in `package.json` and `package-lock.json`. The only implemented route is `/`; the rest are documented in `README.md` and will be added with their real behavior and authorization. The root page uses a white/near-black shell with pale-grey supporting text and no fabricated projects or counts. Source folders now separate App Router, shared layout, future browse components, validation, server data, public data contract, and Supabase browser/server factories. The factories use only the publishable key and are lazy, so the shell starts without credentials; no data or Auth flow was claimed functional. No schema, RLS, storage, or protected routes were added.

**Files added for Prompt 03:** `.env.example`, `.gitignore`, `README.md`, `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `app/layout.tsx`, `app/globals.css`, `app/(public)/page.tsx`, `components/layout/SiteShell.tsx`, `components/browse/README.md`, `lib/supabase/config.ts`, `lib/supabase/browser.ts`, `lib/supabase/server.ts`, `lib/validation/README.md`, `lib/data/README.md`, `types/public-project.ts`, and `tests/supabase-config.test.ts`. This tracker was updated. Prompt 00 separately added `docs/REPOSITORY_AUDIT.md` and updated this tracker.

**Checks run:** `npm ci` passed; `npm run build` passed (Next.js 16.4.2, route `/` statically generated); `npm run typecheck` passed (`strict: true`); `npm run lint` passed with no warnings after fixing the PostCSS export; `npm test` passed (2 tests in 1 file). `npm run dev -- --port 3100` became ready and `curl http://localhost:3100/` returned HTTP 200 with the expected heading/text. `npm audit --omit=dev --json` found 0 vulnerabilities. The full `npm audit --json` reported 5 high advisories in the development ESLint chain via `fast-glob` → `micromatch` → `braces`; current npm metadata offered no compatible patched `braces` release, and npm's suggested downgrade of `eslint-config-next` to 14 would conflict with Next 16. These are recorded as an unresolved development-tool advisory, not a failing required Prompt 03 gate. There were no preexisting app checks to compare against; all initial build/lint/test issues arose during scaffolding and were fixed.

**Security/configuration:** `.env.local` is ignored and no real credential is present. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are described in `.env.example`; they must come from a safe local/development Supabase project before connection-dependent work. No secret/service-role key is used. Client factories alone do not enforce authorization: the later Auth prompt must add the documented Next.js proxy, verified identity checks, and RLS-backed access before protected routes are implemented. A safe test Supabase project remains necessary for later migration and permission gates.

## Milestone 2 — public screenshot-aligned pages

**Status:** not started

- [ ] Build shared navigation, tokens, cards, browse toolbar, filters, and public data queries.
- [ ] Build homepage, Discover, Categories, category results, and project detail with real published content and working URL search/filter/sort/pagination.
- [ ] Verify approved-only list/detail/count/media queries and empty, loading, error, responsive, and keyboard states.
- [ ] Compare all five reference layouts at comparable viewport widths, including four cards closed and three beside an open desktop filter sidebar.

**Evidence:** None yet.

## Milestone 3 — student creation and bookmarks

**Status:** not started

- [ ] Implement saved-project toggle and Saved Projects using real records, excluding unpublished content.
- [ ] Build student dashboard and persistent four-step project editor with owner-only drafts, validation, and resume.
- [ ] Add authorized private image/PDF uploads, preview, submission, feedback/status, and new revisions for updates.
- [ ] Verify save/unsave, draft save/refresh, upload limits, submit immutability, cross-student denial, and published-revision stability.

**Evidence:** None yet.

## Milestone 4 — moderation and safety

**Status:** not started

- [ ] Build admin review queue/detail and atomic approve, request-changes, and reject decisions.
- [ ] Add category management, confidential reports, unpublication, and audit history.
- [ ] Verify admin-only access, concurrent/double decisions, feedback persistence, public appearance after approval, and immediate public removal after unpublication.

**Evidence:** None yet.

## Milestone 5 — quality and release preparation

**Status:** not started

- [ ] Build information pages and complete responsive, accessibility, SEO, loading, empty, and error states.
- [ ] Run unit, database/security integration, and end-to-end journeys plus five-reference visual comparison; fix failures.
- [ ] Perform security review; document setup, migrations, secrets, admin bootstrap, deployment, and known limits in README.
- [ ] Verify type check, lint, tests, build, launch gates, and owner/legal review readiness; produce honest final report.

**Evidence:** None yet.

## Open environment and access items

- Foundation app and scripts are present. No Supabase schema, migration, RLS policy, bucket, or test project is configured; database and permission checks cannot run yet.
- Supabase project access, safe local/test credentials, and deployment target have not been established. Confirm these when foundation or integration work requires them; never record secrets here.
- Privacy/terms and applicable legal/policy review are required before public launch. This is a release dependency, not a request to add age or guardian onboarding.

## Decisions recorded

- V2 is the behavioral specification; the five screenshots govern public visual structure and take precedence over older green-accent concepts.
- The MVP uses normal email/password Auth and no location, age, guardian, or school onboarding fields.
- The public archive uses only approved published revisions; bookmarks do not grant access to unpublished content.
- This Prompt 01 step changes documentation only. No application feature is represented as working.
- Prompt 02 keeps the category toolbar required by V2 although it is outside the visible category PNG crop; uses the complete navbar visible in the scrolled/filter/detail references although the first homepage PNG does not show its Publish button; and treats all screenshot counts, projects, names, and photos as placeholders. This step changes documentation only.
- Prompt 03 uses npm and current documented Next.js 16 / Tailwind 4 / Supabase SSR client APIs. It adds only the root route and a minimal shell; unfinished student/admin routes will arrive with server authorization rather than placeholder pages.

## Update protocol

After each prompt, change the relevant milestone status and checklist, add dated evidence with exact commands and results, record any configuration dependency or design/security decision, and keep unverified items unchecked. A milestone may move to `verified` only after its required checks pass; record `blocked` with the failure and next action when progress truly depends on missing access or a failed gate.
