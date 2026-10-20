# Zim Science Projects Archive

Foundation for a student science project archive. The source of truth is [V2](ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md), with the five PNGs in `design-references/` as public visual references. Only the root foundation page exists at this milestone; it does not present projects or claim that Supabase is connected.

## Run locally

Use Node.js 22 or later and npm. From the repository root:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. The foundation page runs without Supabase credentials. Before implementing or using Supabase features, copy `.env.example` to `.env.local` and set the project URL and publishable key from a safe local or development project. Keep all privileged keys server only; none is required by this foundation.

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Structure and planned routes

| Path | Purpose |
| --- | --- |
| `app/` | App Router pages and global CSS; currently only `/` |
| `components/layout/` | Shared page shell |
| `components/browse/` | Future domain browse components |
| `lib/validation/` | Future server input schemas |
| `lib/data/` | Future server-only authorized queries |
| `lib/supabase/` | Public-key browser and cookie-aware server client factories |
| `types/` | Public data contracts |
| `tests/` | Foundation and later feature tests |

The intended public URLs are `/`, `/discover`, `/categories`, `/categories/[slug]`, `/projects/[slug]`, `/about`, `/guidelines`, `/privacy`, and `/terms`. Auth routes are `/signup`, `/login`, `/forgot-password`, and `/reset-password`. Student routes are `/dashboard`, `/dashboard/saved`, `/dashboard/projects/new`, `/dashboard/projects/[id]`, `/dashboard/projects/[id]/edit`, `/dashboard/projects/[id]/preview`, and `/settings`. Admin routes are `/admin/reviews`, `/admin/reviews/[revisionId]`, `/admin/categories`, `/admin/reports`, and `/admin/projects`. Only `/` is implemented now; protected routes will be added with server authorization and RLS in later prompts.

Supabase Auth session refresh via Next.js proxy, migrations, RLS, private storage, public queries, and the rest of the route map are later milestones. See [implementation progress](docs/IMPLEMENTATION_PROGRESS.md) for verified status and blockers.
