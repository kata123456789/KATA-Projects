# Public archive reads

`public.ts` is the server-only data boundary for public cards, detail, and active
category counts. It returns named DTO fields and uses the caller's Supabase
session with invoker-secured views and RLS. `public-input.ts` normalizes URL
filters; unknown category slugs are ignored after comparing them with active
categories. The default page size is 12. An out-of-range page returns an empty
`items` array with the real `total` and `totalPages`.

The views in `20261021162452_public_read_queries.sql` join the project to
`published_revision_id` and require an approved revision belonging to that
same project. They do not look up the latest revision number. Public media is
limited to accepted files on that approved pointer. DTO media URLs use the
cookie-free `/api/media/public/[id]` route, which serves a file only while the
anonymous `public_project_media` view lists it and lets Vercel's CDN cache it
under purgeable tags (see `docs/MEDIA_STORAGE_FOUNDATION.md`); they never contain
Storage keys or signed Storage paths. Public
bylines come from the approved revision's `author_byline` snapshot.

`20261022174719_admin_category_management.sql` keeps already published
projects visible when an admin deactivates their category. The category index,
dropdown and filter sidebar list active categories only, and the old category
URL returns 404. A published project's direct URL, global browse/search
result, category label and accepted media stay available while the project
remains published. New submissions must select an active category. Reactivating
a category restores its index page and filter choice. Admin counts include
currently published approved pointers even for inactive categories; pending
updates never affect them. Category IDs and slugs stay stable, and category
rows with project references are retained rather than deleted.

`GET /api/projects`, `GET /api/projects/[slug]`, and `GET /api/categories`
expose the same safe data for future UI consumers. All responses are uncached
so unpublication takes effect on the next request. Search uses a GIN-indexed
revision document covering title, summary, and tags. The latest order is
`last_published_at DESC, id ASC`. Counts and lists use the same filters.
The list response also includes `savedIds` for the signed-in viewer, scoped to
the returned page, so appended cards have their bookmark state without a
per-card query. Guests receive an empty `savedIds` array.
The Discover year facet comes from `public_project_year_counts()`, which groups
the same invoker-secured approved pointer view rather than scanning draft or
latest revisions. A selected valid year with zero current matches remains
visible as a checked, zero-count option so it can be removed from a deep link.

Rollback-only fixtures in `tests/public-data-permissions.sql` verify visibility,
search, combined filters, category counts, pagination, and media metadata.
The test project remains empty afterward. An HTTP smoke check currently covers
the empty archive; populated HTTP responses and publication/unpublication
lifecycles will be exercised with the later moderation and public UI flows.
