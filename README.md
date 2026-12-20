# The Ambition Archive

Student science projects from Zimbabwe. (Internal project name: Zim Science Projects Archive.)

**Public launch gate:** [Owner and legal launch checklist](docs/LAUNCH_CHECKLIST.md). Privacy and Terms are review-required drafts until that checklist is completed.

Foundation for a student science project archive. The source of truth is [V2](ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md), with the five PNGs in `design-references/` as public visual references. Auth pages and protected route gates are implemented; public discovery, project editing and moderation pages remain unfinished.

## Run locally

Use Node.js 22 or later and npm. From the repository root:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Public placeholders run without Supabase credentials. For Auth, copy `.env.example` to `.env.local` and set the project URL, publishable key and `APP_URL` from a safe local or development project. See [Auth setup](docs/AUTH_SETUP.md) for provider settings and email templates. Keep privileged keys out of the app and all `NEXT_PUBLIC_` variables.

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Structure and planned routes

| Path | Purpose |
| --- | --- |
| `app/` | App Router pages, Auth actions and global CSS |
| `components/layout/` | Shared page shell |
| `components/browse/` | Future domain browse components |
| `lib/validation/` | Future server input schemas |
| `lib/data/` | Future server-only authorized queries |
| `lib/supabase/` | Publishable-key browser and cookie-aware server client factories |
| `types/` | Public data contracts |
| `tests/` | Foundation and later feature tests |

Public and student/admin URLs follow the route map in [V2](ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md). The Auth forms at `/signup`, `/login`, `/forgot-password`, and `/reset-password` are implemented. Student and admin URLs currently render honest fallback pages behind server-side authentication and role checks.

Supabase cookie sessions refresh through the Next.js proxy; the schema and RLS migrations are present. Private storage flow, public queries and the student/admin product flows are later milestones. See [implementation progress](docs/IMPLEMENTATION_PROGRESS.md) for verified status and blockers.
