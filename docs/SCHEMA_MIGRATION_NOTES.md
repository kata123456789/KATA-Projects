# Prompt 06 schema and migration notes

Status on 21 October 2026: **applied and verified on owner-authorized Supabase project `amnvfudtqdmuptrixbkq` after a full reset**. A local PostgreSQL or Docker runtime is still unavailable. The database is a closed foundation for this application; client-facing RLS grants, Storage policies, and application flows remain future prompts.

## Files and ordering

1. `supabase/migrations/20261020231700_core_archive_schema.sql` creates nine application tables, enum types, constraints, indexes, triggers and a private helper schema. It does not create a tenth application table.
2. `supabase/migrations/20261020231835_default_categories.sql` installs the eight specified categories with `ON CONFLICT DO NOTHING`.
3. `supabase/migrations/20261021065210_private_media_bucket.sql` creates the locked private `project-media` bucket and removes one-time cleanup policies from the previous project state.
4. `supabase/seed.sql` repeats only those idempotent category inserts for local `db reset`. It adds no fabricated projects or users.
5. `supabase/verify_schema.sql` contains read-only catalog queries and expected-result checks.

The Supabase CLI package is pinned at `2.121.0` in `package.json` and the lockfile. `supabase/config.toml` is source-controlled and opts out of automatic public-table Data API exposure. The initial schema migration explicitly enables RLS on all nine tables and revokes `anon` and `authenticated` table access. Prompt 07 must add reviewed grants **together** with matching policies before the app can read or write those tables. Do not relax grants merely to make a screen render.

## Owner-authorized remote reset and verification

The owner identified the connected project as the intended ZSA project and explicitly requested an entire reset. Before reset it contained two Auth users, three projects, four private media objects and six unrelated migrations. The four objects were deleted through the Supabase Storage API, and the now-empty old bucket was deleted through the same API. The previous application schemas and Auth users were then removed, the repository schema/category migrations and private-bucket migration were applied, and remote migration-history versions were aligned to the three source filenames. No previous application content or accounts remain.

The existing Supabase project identity, API keys, display name and dashboard-level Auth settings were retained; this was a full application-data/schema reset inside the same project, not deletion and recreation of the Supabase project itself.

Live catalog checks returned exactly nine application tables with RLS enabled, eight categories, zero Auth users/projects/revisions/media, one private `project-media` bucket, zero storage objects, zero client table grants and zero active public/Storage policies. A temporary Auth insert verified the student profile trigger; rollback-only tests rejected cross-project published pointers, duplicate covers/PDFs/reviews, a second pending revision and editing submitted content. A complete approved publication transaction passed deferred checks and was rolled back, leaving the database empty. A publishable-key category read returned HTTP 401 / SQLSTATE 42501 as expected for the closed baseline. Supabase security advisors reported only expected no-policy information; performance advisors flagged the composite pointer FK index and unused indexes on an empty database. App typecheck, lint, 13 tests and build passed with ignored local `.env.local` configured using only the publishable key. No privileged key was written to the repository.

The first extended negative-test attempt stopped because its synthetic PDF was still `pending` when the revision was submitted; the corrected test used `accepted` media and passed. Both attempts left zero rows. The local CLI still lacks Docker/Postgres and a Supabase CLI login, so the database checks used the connected Supabase tool on the explicitly authorized project.

## Relationships and invariants

- `profiles.id` references `auth.users.id`. An `auth.users` insert trigger creates a profile using only the new user ID, so its trusted default role is `student`; user metadata cannot choose a role. Existing Auth users are backfilled as students if they lack a profile. No browser role update is granted.
- `projects.owner_id` references profiles. Project ID, owner and slug cannot be changed by an update. Each revision belongs to a project and has a unique `(project_id, revision_no)`; only one revision per project can be `pending_review`.
- The cyclic published pointer is added **after** `project_revisions` exists. Its deferred composite FK `(projects.published_revision_id, projects.id) → (project_revisions.id, project_revisions.project_id)` prevents cross-project pointers. A deferred constraint trigger also requires the final pointed revision to be approved and have an approved moderation decision. `published` requires the pointer and publication timestamps. Admin approval code must update revision status, insert its one review and audit row, and switch the pointer in one transaction.
- A final revision status must have a matching moderation decision at commit. `moderation_reviews.revision_id` is unique and review/audit rows are append-only. A submitted revision's content cannot be edited; only a new draft can hold changes. Media edits require a draft, all media must be accepted before submission, and the media trigger serializes uploads to enforce six images.
- Partial unique indexes allow at most one cover image and one PDF per revision. A saved-project composite primary key prevents duplicate bookmarks. Indexes cover owner lists, current public pointer and publication date, category/year, pending queue, media ordering, saves, reports and full-text title/summary search. Tags have a separate GIN index; public queries must still join through `published_revision_id` and check the project is `published`.
- RLS/grants are deliberately closed. The third migration creates a private bucket but no upload/download policy. Prompt 07 policies, upload signature checks, server authorization, and moderation transactions remain required before data features open.

## Safe local verification, once a disposable runtime exists

First confirm Docker or another CLI-compatible **local** runtime is running and no remote project is linked for the commands below. Do not use `--linked`, `db push`, or `--db-url` for this check. The commands and flags were discovered from CLI `--help` for version `2.121.0`.

```sh
npx supabase start
npx supabase db reset --local
npx supabase migration list --local
npx supabase db query --local --file supabase/verify_schema.sql
npx supabase db advisors --local --type security
npx supabase db advisors --local --type performance
```

Expected read-only query results: application table count `9`; default category count `8` with the eight names in the seed; RLS-enabled table count `9`; one composite published-revision FK and the pointer-required check; the four named partial/search indexes; profile role default `'student'`; unexpected sensitive-column count `0`; and **zero** `anon`/`authenticated` table-grant rows. Repeat the category seed locally and check the category count stays `8` to verify idempotency. Then run transaction-scoped negative cases for cross-project published pointers, unreviewed/unapproved pointers, duplicate cover/PDF, duplicate review, second pending revision, submitted snapshot edits, and role self-promotion before marking this milestone verified.

**Original local check:** `npx supabase db query --local 'select 1 as local_database_reachable'` returned exit code `1`, `DbConnectError`, `ECONNREFUSED 127.0.0.1:54322`. The later owner-authorized remote reset and verification are recorded above; local reset testing is still unavailable.

## Rollback and deployment

On a disposable local database, `db reset --local` rebuilds from all migrations and destroys local data. No down migration is shipped because removing these tables after real projects exist would be destructive. If a deployment migration fails, stop and inspect the transaction/migration history; create a reviewed forward fix rather than deleting history or running a broad `DROP ... CASCADE`. Before any nonlocal application, confirm the target, back it up, inspect existing `public`/`auth` objects and grants, and run the migrations and negative tests against a separate development project first. The current environment does not satisfy that gate.

Current Supabase references consulted: [local development workflow](https://supabase.com/docs/guides/local-development/cli-workflows), [Auth user management triggers](https://supabase.com/docs/guides/auth/managing-user-data), [RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security), [Data API grants](https://supabase.com/docs/guides/api/securing-your-api), [Storage object deletion](https://supabase.com/docs/guides/storage/management/delete-objects), and the [2026 Data API grant change](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically).
