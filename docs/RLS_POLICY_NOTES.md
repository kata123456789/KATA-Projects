# Prompt 07 — RLS and Data API boundary

This records the Prompt 07 baseline. Prompt 10 adds accepted, currently
published media metadata for public reads, two invoker-secured public views,
the active-category count function, and a search-document column grant.
The current public boundary is documented in [`lib/data/README.md`](../lib/data/README.md)
and [`20261021162452_public_read_queries.sql`](../supabase/migrations/20261021162452_public_read_queries.sql).

Applied on 21 October 2026 to the owner-designated, empty Supabase project `amnvfudtqdmuptrixbkq`. The source migrations are [`20261021080138_archive_rls_boundaries.sql`](../supabase/migrations/20261021080138_archive_rls_boundaries.sql) and [`20261021080904_consolidate_read_policies.sql`](../supabase/migrations/20261021080904_consolidate_read_policies.sql). All nine application tables were already RLS enabled by the core schema migration. The first migration re-revokes inherited client grants; the second merges overlapping read policies without changing visibility. `PUBLIC` has no application table or privileged function grants.

## Exact policies

| Table | Policy names and effect |
| --- | --- |
| `profiles` | `profiles_select_own_or_admin` — own row or active admin; `profiles_update_own_name` — active owner's row before and after update. |
| `categories` | `categories_select_active` — active rows for anon; `categories_select_authenticated` — active rows or all rows for active admin; `categories_admin_insert`, `categories_admin_update` — active admin only, with `WITH CHECK` on both mutations. |
| `projects` | `projects_select_published` — published rows for anon; `projects_select_authenticated` — published, owner, or active admin rows; `projects_insert_own_unpublished` — active owner, initial unpublished state and null publication pointer/dates. No client UPDATE/DELETE policy. |
| `project_revisions` | `revisions_select_published` — approved revision at the published project's exact `published_revision_id` for anon; `revisions_select_authenticated` — that same public revision, owner, or active admin; `revisions_insert_own_draft` — active owner's draft; `revisions_update_own_draft` — active owner's draft on both `USING` and `WITH CHECK`; `revisions_delete_own_draft` — active owner's draft only. |
| `project_media` | `media_select_owner_admin` — metadata for revision owner or active admin. No client mutation policy. |
| `saved_projects` | `saved_select_own_published`, `saved_insert_own_published`, `saved_delete_own_published` — owner only and target project currently published; insert also requires active account. |
| `moderation_reviews` | `reviews_select_owner_admin` — owner of reviewed revision or active admin. No client mutation policy. |
| `content_reports` | `reports_admin_select`, `reports_admin_update` — active admin only, with `WITH CHECK` on update. No client INSERT/DELETE policy yet. |
| `audit_events` | `audit_admin_select` — active admin only. No client mutation policy. |

The role predicates `archive_internal.active_user()` and `archive_internal.is_admin()` read the live protected `profiles` table by `auth.uid()`. They never trust user-editable metadata. They are `SECURITY DEFINER` with an empty search path, located in the unexposed `archive_internal` schema, and executable by `authenticated` only. `public.review_revision` and `public.unpublish_project` are authenticated-only invoker wrappers around narrow internal routines. Each routine checks a live active admin and writes an audit event; review locks the pending revision and its project, records one decision, changes status, and updates the public pointer in one transaction. No browser/client role can directly update publication fields or insert a review/audit event.

## Exact grants

| Role | Grants |
| --- | --- |
| `anon` | `SELECT` on `categories`; `SELECT(id, slug, publication_state, published_revision_id, last_published_at)` on `projects`; `SELECT(id, project_id, status, title, category_id, project_year, summary, problem_statement, objectives, methodology, results, conclusion, references_text, tags, author_byline)` on `project_revisions`; `SELECT` on `public_project_cards`. No other application table or function grant. |
| `authenticated` | `profiles`: `SELECT`, `UPDATE(display_name)`; `categories`: `SELECT`, `INSERT/UPDATE(name, slug, description, icon_name, display_order, is_active)`; `projects`: `SELECT(id, owner_id, slug, publication_state, published_revision_id, first_published_at, last_published_at, created_at, updated_at)`, `INSERT(owner_id, slug)`; `project_revisions`: `SELECT`, `INSERT(project_id, revision_no, title, category_id, project_year, summary, problem_statement, objectives, methodology, results, conclusion, references_text, tags, author_byline, originality_attested_at)`, `UPDATE(title, category_id, project_year, summary, problem_statement, objectives, methodology, results, conclusion, references_text, tags, author_byline, originality_attested_at)`, `DELETE`; `project_media`: `SELECT(id, revision_id, media_type, original_filename, mime_type, size_bytes, alt_text, is_cover, sort_order, validation_status, created_at)`; `saved_projects`: `SELECT`, `INSERT(user_id, project_id)`, `DELETE`; `moderation_reviews`: `SELECT(id, revision_id, decision, feedback, reviewed_at)`; `content_reports`: `SELECT`, `UPDATE(status, resolved_by, resolved_at)`; `audit_events`: `SELECT`; `public_project_cards`: `SELECT`; `EXECUTE` on the four helper/operation routines and two public wrappers. All row access remains subject to the named RLS policies. |

`storage_key` has no `anon` or `authenticated` column grant. There is no client `UPDATE` grant on `profiles.role`, `profiles.account_status`, `projects.owner_id`, `projects.publication_state`, `projects.published_revision_id`, or `project_revisions.status`. The `public_project_cards` view uses `security_invoker=true`, so its joins obey caller RLS, and projects only eight DTO columns: `id`, `slug`, `title`, `summary`, `project_year`, `category_slug`, `category_name`, `published_at`.

## Checks and limits

- [`tests/rls-permissions.sql`](../tests/rls-permissions.sql) ran against the designated project in a rollback-only transaction. It impersonated `anon`, two separate student identities, and an active admin using PostgreSQL role plus request JWT subject. It checked private/approved/pending visibility, own/cross-user drafts and media metadata, role/account/owner/publication/status denial, own/published bookmark rules, admin queue/reports/categories, decision and unpublication audit, current public DTO results, and deferred constraints. It passed twice; the final version includes media fixtures and `SET CONSTRAINTS ALL IMMEDIATE`.
- A publishable-key HTTP check returned 200 for active categories and the empty public DTO, 401 for anonymous `profiles` and `project_media.storage_key`, and 400 for a nonexistent `public_project_cards.storage_key` projection. The DTO has exactly the eight catalog columns listed above. Empty project results reflect this project's lack of production content, not seeded examples.
- Catalog audit showed all named policies, `security_invoker=true`, no anonymous execute on internal helpers or public review/unpublish wrappers, and no client grant on `project_media.storage_key`. Supabase security advisors returned no lints. The performance advisor's overlapping-policy warning disappeared after the second migration; remaining informational findings are an uncovered composite published-pointer FK index and unused indexes on this empty project. Post-test counts: zero Auth users, projects, media rows, bookmarks, and Storage objects.
- The `project-media` bucket remains private with no `zsa_%` Storage object policy. Actual upload, file signature/MIME validation, owner-scoped object paths, and short-lived signed delivery are Prompt 09 work; this migration intentionally leaves files inaccessible. Real email/password student/admin HTTP sessions are Prompt 08 work. The SQL tests exercise database-role authorization, while only anonymous behavior was exercised over HTTP.

Current documentation checked: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [private Storage buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals), and [private downloads](https://supabase.com/docs/guides/storage/serving/downloads). The changelog's [Data API grant change](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically) supports explicit grants in this migration.
