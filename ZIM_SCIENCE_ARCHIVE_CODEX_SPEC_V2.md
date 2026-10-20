# Zim Science Projects Archive — Codex Build Specification (Screenshot-Aligned MVP)

> **Document version:** 2.0 · 20 October 2026  
> **Audience:** OpenAI Codex / software engineers / UI implementers  
> **Source of truth:** THIS FILE + the five provided screenshot references (listed below)  
> **Build target:** A production-minded, working MVP, not a static screenshot recreation  
> **Primary goal:** Preserve, publish, discover, and read student science fair projects in Zimbabwe.

---

## 0. READ FIRST — CODEX INSTRUCTIONS

### 0.1 Execution contract

1. **Inspect the current repository first.** Preserve working architecture, installed conventions, components, and migrations. Do not blindly overwrite existing code.
2. **Read all five screenshot references before implementing the public UI.** They are the primary visual authority. This document describes them in sufficient detail even when the files are unavailable, but the images should be consulted for visual comparison when present.
3. Build the screenshots' exact **information hierarchy, layout rhythm, shapes, relative widths, grid rules, navigation, controls, and card structure**. Do **not** replace them with a generic SaaS landing page, colorful dashboard, or marketing site.
4. Build the **missing screens** specified in this document using the **same** design system so the application feels like one cohesive product.
5. Make **real functionality**: database, authentication, authorizations, actual search/filter/sort, drafts, media uploads, publishing/moderation, saves, and error handling. Do not wire buttons to fake alerts or hard-coded production records.
6. Use TypeScript with strict types; validate untrusted inputs on the server. All public queries return **only approved, currently published revisions**.
7. **Do not add location capture** (country, province, coordinates, IP geo, address), age/date-of-birth verification, guardian-consent onboarding, or school registration. Zimbabwe is the initial launch context, not a registration field.
8. **Use normal email/password signup and login**, logout and password recovery. Students submit independently. Admins approve before public publication.
9. Bookmark icons **are present in the reference screenshots**; unlike the earlier draft, implement a tiny, functional **Save Project** feature, using one join table. Do **not** add likes, comments, messaging, follows, or feeds.
10. Use placeholders only during development; live production pages must use real database records. No fake public counts, science claims, student names, endorsements, or broken buttons.
11. Work in small, verifiable milestones. Run migrations, type checks, linting, tests and UI checks after appropriate milestones. Provide a clear completion report.
12. Never expose secret or service-role keys in browser code; don't touch production infrastructure or data without explicit permission.

### 0.2 Product non-goals (strict MVP exclusions)

- No location/location permissions or province, city, district, address, school location, or map screens.
- No age verification, date of birth, guardian approval, guardian email, or consent-verification product screens.
- No teacher or school accounts. No multi-author invitation system in v1.
- No likes, reactions, comments, followers, direct messages, rankings, competition judging, voting, leaderboards, subscriptions, ads, or AI recommendations.
- No large analytics suite, public student social profiles, or advanced personalized homepage.
- No extra homepage sections that interrupt the screenshot's **hero → browse controls → project grid** flow.

> **Legal note:** Skipping product-level age/guardian workflows is an explicit owner instruction, not legal clearance. Include concise, real privacy/terms pages and flag legal/policy review before public launch. Do not silently invent intrusive onboarding flows.

### 0.3 Definition of a successful build

A guest can land on a visually faithful homepage, search/filter by discipline or year, open an approved project, and read its actual scientific content. A student can register, create a project, upload photos, submit for review, and see status/feedback. An admin can approve it, after which it enters the public archive. Save/bookmark works for logged-in students. Unauthorized users never see private drafts or moderation data.

---

## 1. SCREENSHOT REFERENCES — DESIGN AUTHORITY

Keep the supplied files in `design-references/` in the repository if Codex can access them. **Do not use the screenshots themselves as UI backgrounds**; implement genuine responsive HTML/CSS/React.

| Reference image | Expected filename | Target screen / key insights |
|---|---|---|
| 01 | `Main page.png` | Header; minimalist centered hero; two CTAs; browse toolbar; 4-column simple project cards. |
| 02 | `Main page scrolled.png` | Scrolled homepage: toolbar followed immediately by more project cards; no unrelated features between. |
| 03 | `Category page.png` | Category listing with centered `Biology` title, live results count, toolbar and 4-column grid. |
| 04 | `Filter.png` | Discover in expanded-filter mode: wide light-grey left filter panel; main area toolbar; 3-column grid. |
| 05 | `Project detail page.png` | Project detail: top 2-column text/media hero and stacked large grey research-information rows. |

### 1.1 Screenshot-to-implementation fidelity checklist

- [ ] Minimal white site-wide background; nearly black text and primary buttons.
- [ ] Same restrained logo/navigation arrangement (`Explore`, `Category`, `More`, `Log in`, `Publish`).
- [ ] Thin border under main navbar, no thick shadow.
- [ ] Home hero centered in generous whitespace; bold two-line headline.
- [ ] Homepage visible browse toolbar precedes card grid directly.
- [ ] Desktop projects show **four cards per row** with the filter pane closed.
- [ ] Expanded filter drawer occupies a desktop left sidebar and results become **three cards per row**.
- [ ] Filters panel uses pale grey background, sections separated by thin dividers, checkbox rows, and top `Clear all` action.
- [ ] Cards have photo-first composition, small title/summary/action, very light border, barely rounded corners; bookmark icon top-right over image.
- [ ] Category page has large centered category title and a real count above grid.
- [ ] Project detail starts with category chip, project title, meaningful summary, public byline/avatar fallback, `Share` button to the left of a large cover image.
- [ ] Research sections render as broad light-grey stacked horizontal panels with document icon + heading/content.
- [ ] No gradients, glass effects, oversized cards, purple decoration, complex dashboards in public pages, or gratuitous graphic elements.
- [ ] Layout remains usable at mobile and tablet widths; screenshot fidelity means **responsive adaptation**, not fixed pixel dimensions.

### 1.2 Handling screenshot placeholders and inconsistencies

The screenshots are **UI references, not canonical product data**. They contain repeated placeholder card titles (`Explore Projects`), generic descriptions, generic body text in all research sections, reused photos, and a sample count (`324`). Implement **actual fields**: project-specific title, real stored summary, matched uploaded cover image or neutral placeholder, actual category and actual pagination count. Never seed fake public projects merely to reproduce those values. The sample project titled `Solar-Powered mobile phone charger` is an illustration, not required production content.

The `Category` button in the screenshots means select a category/filter; the nav's `Category` link means browse available categories. `More` can contain About, Guidelines, Privacy/Terms and possibly a Help item. `Publish` remains visible even when logged out, routing through authentication.

### 1.3 Visual design precedence

1. **The five attached screenshots** (current instructions).
2. **This document's exact behaviour, flows and component rules**.
3. Existing project brand assets / established code when compatible.
4. Sensible developer defaults where unspecified.

If screenshots conflict with the old spec's green accent / three-column grid / extra homepage category tiles, the **new screenshots win**: use near-monochrome styling and a 4-column desktop grid. Green may be used sparingly to signal success or a meaningful status, but it is **not** the primary decorative accent in this version.

---

## 2. DESIGN SYSTEM — IMPLEMENTATION VALUES

The following are **starting design tokens** derived from the screenshots, not a demand for pixel-perfect 1:1 use at every viewport. Adjust via visual comparison.

### 2.1 Colors and surfaces

| Token | Suggested value | Usage |
|---|---|---|
| `--background` | `#FFFFFF` | Main pages |
| `--foreground` | `#171717` | Headlines/body |
| `--muted-foreground` | `#626262` | Descriptions, help text |
| `--surface-muted` | `#F0F0F0` | Inputs, category chip, buttons, filter panel, research panels |
| `--surface-subtle` | `#F7F7F7` | Light card hover, skeleton |
| `--border` | `#E8E8E8` | Navbar and card borders |
| `--primary` | `#050505` | Solid CTA, selected strong action |
| `--primary-foreground` | `#FFFFFF` | Button text |
| `--success` | `#16754D` | Small successful publication state only |
| `--danger` | `#B42318` | Errors and destructive-action UI |
| `--focus` | `#1E40AF` | Clearly visible accessibility focus ring |

Use a sans-serif typeface close to the screenshots: `Inter` or `Arial`/system sans. Keep text sharp and legible. Use **black primary buttons, grey secondary buttons**. No purple theme.

### 2.2 Layout and sizing

| Element | Desktop | Mobile / responsive |
|---|---|---|
| Header | about 72–80px tall; bottom 1px border | about 64px; accessible mobile menu |
| Main content | max ~1280–1360px, responsive horizontal padding 32–48px | 16–20px horizontal padding |
| Hero | centered, max text width ~700px; generous top/bottom margins | headline 32–38px and reduced vertical gaps |
| Hero title | ~46–52px bold; wraps to 2 lines | ~34px, natural wrapping |
| Hero description | ~15–16px; moderate line-height | ~14–16px |
| Main project grid, filters closed | 4 equal columns, gap 16–20px | 2 cols mid-size; 1 col narrow |
| Grid, filters open | left sidebar ~280–320px + 3 equal card columns | overlay filter drawer; unchanged mobile grid |
| Card image | aspect ratio ~1.85–2.0:1; cover-cropped | same consistent ratio |
| Card title | ~16px, semibold | ~15–16px |
| Card summary | ~13–14px, 2-line clamp | same |
| Card action | small light-grey text button/link ~13px | touch target must still be accessible |
| Inputs/filters | ~42–48px high, light grey filled, 6–9px radius | full-width or scrollable chip controls |
| Detail hero | ~50/50 split with ~24–32px gap | text first, image second, single column |
| Detail section panels | ~`#EFEFEF`, 8px radius; 18–24px gap | stacked with tighter padding |
| Content readability | headings ~30–34px detail / section copy ~15px | prevent very long lines |

Prefer CSS grid/flex for responsiveness; avoid forced heights for card bodies or content sections. Use aspect-ratio for image dimensions and sensible object-position. Respect reduced-motion preferences.

### 2.3 Navigation

**Desktop navbar, left to right:** small distinctive logo glyph (recreate as a simple scalable mark if brand SVG unavailable), `Explore`, `Category`, `More`; flexible spacer; `Log in` (text); `Publish` (black solid button).

- `Explore` -> `/discover` or current homepage browse section depending on route; be consistent. Recommend `/discover`.
- `Category` -> `/categories`.
- `More` -> menu with About, Submission Guidelines, Privacy, Terms.
- `Log in` -> `/login`; if authenticated replace with `Dashboard` / account menu with logout.
- `Publish` -> `/dashboard/projects/new` when logged in, or `/login?next=/dashboard/projects/new` when logged out. Validate the `next` parameter as an internal relative path to prevent open redirects.
- Active top-level nav item uses a **subtle underline** (as screenshot's `Explore`).
- Mobile: compact logo + menu button and visible or accessible Publish CTA; open a keyboard-accessible menu with the same links.
- Header should remain visually modest; don't turn it into a large branded feature banner.

### 2.4 Project cards — reusable design contract

Structure (exact order):

```text
┌──────────────────────────────────┐
│            COVER PHOTO       [♧] │ ← bookmark icon top-right
│                                  │
├──────────────────────────────────┤
│ Project title (semibold)         │
│ Concise summary, maximum 2 lines │
│ [Explore Projects]               │ ← subdued action
└──────────────────────────────────┘
```

- Light 1px border and 6–8px radius; no prominent shadow or thick outline.
- Photo takes roughly the top 45–55% for standard short cards; uniform aspect ratio across the grid.
- Overlay bookmark control uses an actual bookmark icon; white/icon-background treatment sufficient for contrast.
- Title and summary are from DB; title clamp two lines, summary clamp two lines.
- Caption/action is `Explore Project` or `View Project` (screenshot `Explore Projects` acceptable, but singular is clearer for an individual item).
- Clicking card image/title/action opens `/projects/[slug]`. The bookmark button's click must **not** trigger card navigation.
- Logged-in users may toggle saved state; show filled icon when saved. Logged-out users clicking bookmark go to login (after explaining saving requires account) and return safely.
- Cards without media show a neutral project-specific fallback with a document/atom icon, not randomly duplicated stock photos.
- Add accessible `aria-label`, keyboard focus, status feedback after saving, and pending state; no uncontrolled hover-only controls.
- **Do not add visible likes, social statistics, ratings or follower counts.**

### 2.5 Shared controls

**Filter**: pale-grey rectangular button with filter icon and `Filter`, toggles desktop sidebar/mobile drawer. **Search**: magnifying glass icon and placeholder `Search projects...`, fills remaining toolbar width. **Category**: neutral dropdown trigger with down-chevron; **Sort: Latest**: neutral dropdown with current sort label. Keep controls the same across home, discover, and category pages.

Sort choices: `Latest` (default), `Oldest`, `Title A–Z`. On active text searches optionally offer `Relevance`; do not silently switch sort in an unexpected way.

### 2.6 UI accessibility and states

- Visible focus ring, semantic headings, labels, screen-reader announcements for updated results.
- Checkboxes have labels, counts are programmatically associated, sidebar close action is discoverable.
- All links and buttons must be interactive. Menus support Escape, keyboard access, outside click/focus handling.
- Provide skeleton states for cards/detail, no-match messaging, graceful failed-image fallback, save/auth errors.
- Pagination or `Load more` must be functional, not an infinite render of duplicate static content.

---

## 3. INFORMATION ARCHITECTURE AND ROUTE MAP

### 3.1 Roles

| Role | Can do |
|---|---|
| Guest | View homepage, browse/category/search, project detail, approved images/PDFs, report content. Can reach signup/login. |
| Student | Guest actions plus save/bookmark, dashboard, own project creation/editing/preview/submission, private status/feedback, own saved projects. |
| Admin | Guest actions and authenticated moderation, project review/approval/rejection/feedback, manage categories/reports, unpublish. |

No role selector at signup. All signups become `student`. Initial admins are promoted through a privileged/manual process only.

### 3.2 All pages and routes

| Area | Screen | Route | Purpose |
|---|---|---|---|
| Public | Homepage | `/` | Hero + immediate browse toolbar and project grid |
| Public | Discover | `/discover` | Search/sort/filters and grid, same visual system |
| Public | Categories index | `/categories` | Browse category options with matching understated cards |
| Public | Category results | `/categories/[slug]` | Centered category heading, count, toolbar, grid |
| Public | Project detail | `/projects/[slug]` | Split header and stacked section panels |
| Public | About | `/about` | Mission and project archive explanation |
| Public | Guidelines | `/guidelines` | What students may submit and minimum fields |
| Public | Privacy | `/privacy` | Privacy information (owner review before public launch) |
| Public | Terms | `/terms` | Terms and content licensing/attribution basics |
| Auth | Signup | `/signup` | Standard email/password registration |
| Auth | Login | `/login` | Email/password sign-in |
| Auth | Forgot password | `/forgot-password` | Reset request |
| Auth | Reset password | `/reset-password` | Secure reset completion |
| Student | Dashboard | `/dashboard` | My projects, statuses, Saved tab |
| Student | New project | `/dashboard/projects/new` | Create project draft |
| Student | Edit draft | `/dashboard/projects/[id]/edit` | Four-step structured editor |
| Student | Media step | editor step `?step=media` | Consistent uploader with preview and progress |
| Student | Preview | `/dashboard/projects/[id]/preview` | Realistic project-detail preview |
| Student | Status | `/dashboard/projects/[id]` | Published status, admin feedback, actions |
| Student | Saved projects | `/dashboard/saved` | Saved/bookmarked published projects |
| Student | Settings | `/settings` | Public display name, password/logout controls |
| Admin | Review queue | `/admin/reviews` | Pending submission table/card list |
| Admin | Review detail | `/admin/reviews/[revisionId]` | Full preview + moderation decision |
| Admin | Categories | `/admin/categories` | Manage category labels, activation and order |
| Admin | Reports | `/admin/reports` | Investigate reported projects |
| Admin | Published projects | `/admin/projects` | Find/unpublish published records |

Use Next.js App Router route groups if convenient. Preserve URLs above.

### 3.3 Main public journeys

```text
Homepage
  ├─ Explore → Discover → Search/Filter/Sort → Project detail
  ├─ Category → Categories index → Category detail → Project detail
  ├─ Bookmark icon → Login (if needed) → Saved projects
  └─ Publish → Login/Signup → Student dashboard → Create project

Student
  Signup/Login → Dashboard → Create → Overview → Research → Media → Review
                                ↓                               ↓
                            Save Draft                        Submit
                                                                 ↓
                                             Pending Admin Review → Published
                                                                   ↘ Changes Requested → New draft revision

Admin
  Login → Review Queue → Submission Review → Approve / Changes Requested / Reject
        → Reports → Resolve / Unpublish
```

---

## 4. PUBLIC SCREENS — PIXEL-INTENT + BEHAVIOUR

### P01. Homepage (`/`) — references: `Main page.png`, `Main page scrolled.png`

**Visual order (must match screenshot):**

1. Thin restrained navbar across full width.
2. **Large centered hero**, lots of intentional white space, no hero background panel/image.
3. Centered bold headline wrapped into two lines.
4. Centered one-paragraph subheading.
5. Two CTAs, side-by-side: light-grey `Get Inspired` → `/discover`; black `Publish Project →` → create/login.
6. Generous whitespace below hero.
7. Single horizontal browse toolbar: `Filter` · large `Search projects...` · `Category` · `Sort: Latest`.
8. Project grid directly below, **four columns desktop**, initially 12 cards (3 rows) and pagination/load-more if records exceed page size.
9. Simple footer below the results.

**Preferred hero copy (match screenshot first):**

> **Explore Ideas That Inspire Innovation.**  
> Discover science fair projects created by students across Zimbabwe. Explore their ideas, learn from their discoveries, and share your own projects to inspire the next generation of innovators.

Avoid replacing this with a different long headline or adding testimonial counters, trending badges, gradient panels, category tile rows, or feature cards above the project grid.

**Behaviour:**

- Search input binds to URL query `q` and filters the visible project grid. Submit with Enter; implement debounced client filtering only if it synchronizes with the canonical URL/server results.
- Category dropdown filters results, including an `All categories` option.
- Filter opens sidebar without changing the hero; when open, the listing below occupies sidebar + three-column results.
- Sort select updates result order; show real results count if space permits but do not force a large count heading into this screenshot's homepage.
- `Get Inspired` navigates to `/discover`; publish initiates login redirect as described.
- Initial records = latest approved projects only; no fabricated demo entries in production.
- If empty, show attractive modest empty state in the grid area: `No projects published yet` and a relevant `Publish a Project` CTA; do not display 12 cloned cards.
- At mobile widths, hero buttons may wrap/stack and browse controls become a search row plus compact scrollable filter buttons.

**Acceptance snapshot:** at ~1280px width, header top, text-center hero, filter toolbar and exactly 4 compact project cards per row when closed.

### P02. Discover (`/discover`) — references: `Main page scrolled.png`, `Filter.png`

This page shares the homepage's exact card and toolbar components but **does not need the large hero**. Position toolbar near page top beneath header and results immediately after. Unfiltered state is a four-column grid, matching the screenshots' browse section. A discrete `Explore Projects` page heading is optional only if it does not push the toolbar far down; prioritize screenshot structure.

**Desktop closed state:**

```text
[Filter] [ Search projects........................................ ] [Category v] [Sort: Latest v]

[ Card 1 ] [ Card 2 ] [ Card 3 ] [ Card 4 ]
[ Card 5 ] [ Card 6 ] [ Card 7 ] [ Card 8 ]
...
```

**Desktop open state:**

```text
┌──────────────────────┐  [Search projects................] [Category v] [Sort: Latest v]
│ Filters    Clear all │
│ ──────────────────── │  [ Card 1 ]   [ Card 2 ]   [ Card 3 ]
│ Category        ^    │
│ □ Biology        23  │  [ Card 4 ]   [ Card 5 ]   [ Card 6 ]
│ □ Chemistry      15  │
│ □ Physics        41  │  ...
│ ──────────────────── │
│ Year            ^    │
│ □ 2024              │
│ □ 2025              │
│ □ 2026              │
└──────────────────────┘
```

**Expanded filter panel:**

- Light-grey panel, approximately 280–320px desktop; nearly full content-grid height or auto height following viewport/content.
- Top `Filters` title and `Clear all` action.
- Divider line then **Category** collapsible section with checkbox list and live per-category counts.
- Divider line then **Year** collapsible section, years dynamically obtained from current published records.
- Checkboxes allow multiple values in sidebar; dropdown selects one category quickly. When sidebar has multiple category selections, the top dropdown shows `Multiple categories` or `Category`.
- Within the same filter dimension (e.g. two checked categories), use **OR**; across dimensions (categories plus years), use **AND**; the search term applies in addition.
- Counts must describe publicly published projects only. Be explicit if counts are unaffected by other active filters versus facet-aware counts; prefer facet-aware where practical.
- `Clear all` removes category/year filters and text query but leaves current sort or resets all controls to defaults consistently; recommend reset all to defaults (`sort=latest`).
- Apply filter changes by updating URL; back/forward browser navigation restores correct controls.
- On mobile, the sidebar becomes a modal bottom sheet/side drawer with `Apply` and `Clear all`; close via X/Escape/outside click, restore focus, prevent background scroll.
- In the open desktop state the left `Filter` toggle may be replaced by/positioned at sidebar boundary but must remain discoverable as a `Close filters` control.
- Do not add a second redundant filter panel or a permanent 4th card column when sidebar is open.

**Canonical URL query contract:**

`/discover?q=solar&category=biology,engineering&year=2025,2026&sort=latest&page=1`

Use stable slugs; `category` and `year` lists are comma-separated safely parsed values. Omit empty params, clamp page to positive int, and reset to page 1 on filter edits. Support loading and empty states and real `Showing X–Y of Z projects` feedback when useful.

### P03. Categories index (`/categories`) — inferred missing screen

Use the exact same header, white page, simple typography and light-grey controls. At the top, a centered title `Browse Categories`, with restrained explanatory one-liner. Beneath it, a grid of 8 modest category cards: icon or thumbnail placeholder, name, one-line description, real published-project count, subtle `Explore Category` action. Avoid oversized colored artwork or landing-page blocks. Each card routes to `/categories/[slug]`.

Seed default categories:

1. Biology
2. Chemistry
3. Physics
4. Computer Science
5. Engineering
6. Agricultural Science
7. Environmental Science
8. Mathematics

Admin may change labels/order. Only active categories show as new-submission choices; legacy public projects can still display an inactive category label if already published.

### P04. Category results (`/categories/[slug]`) — reference: `Category page.png`

**Visual order:**

1. Shared top navbar.
2. Large centered category title (screenshot `Biology`) with substantial but not enormous top margin.
3. Browse toolbar: `Filter` · `Search projects...` · `Category` · `Sort: Latest`, same component dimensions as homepage.
4. Count text at left, above cards: use real values such as `Showing 1–12 of 324 projects` (not hard-coded `Showing Projects 324`). Position may align below toolbar.
5. Four-column grid (no sidebar) / three-column (sidebar open), identical card design.
6. Pagination or Load More below last row.

**Interactions:** category dropdown can switch to another category page; search is scoped to current category by default; year sidebar filters within current category; `Clear all` clears term and year **but preserves the page's primary category** unless user deliberately selects all categories/navigation elsewhere. Show breadcrumbs only if subtle. Unknown category slug yields 404; zero results yields informative empty state.

**Sample viewport fidelity:** screenshot shows centered `Biology` headline approximately size 38–42px, toolbar above or near count, and compact cards with photo area more prominent than copy.

### P05. Project detail (`/projects/[slug]`) — reference: `Project detail page.png`

**This page must follow the screenshot closely.**

**Top content hero (desktop):**

```text
[Category: Energy & Sustainability]       [     LARGE COVER IMAGE          ]
Solar-Powered mobile phone charger         [                                ]
2-line or 3-line actual summary           [                                ]
[round author avatar]  Tinashe M.          [                                ]
[Share (black)]                            [                                ]
```

- Content area begins below nav with ample top space.
- Left text column ~50%, right cover image ~45–50%; no giant tinted hero background.
- Small grey category chip above title.
- Bold title around 30–34px, not as large as homepage hero; natural text wrapping.
- Actual project summary, two to five readable lines; do **not** repeat generic homepage mission copy.
- Public byline with circular initials/avatar fallback; never show private email or account details.
- Small black `Share` button (use Web Share API if supported, otherwise copy canonical URL with confirmation).
- Cover image with roughly 1.4:1 aspect ratio, corner radius 6–8px, `object-fit:cover`; fallback graphic if no image.
- On mobile, stack text followed by cover image, keeping button and author accessible.

**Detailed project content underneath:**

Stack full-width **light-grey information panels** (`#EFEFEF` or similar) separated by ~8–12px, matching screenshot rather than white cards with thin borders. Within each panel: document icon at left (~32px) and content at right, starting with strong 16–18px section title and regular text below. On mobile, keep icons sized modestly and ensure text wraps naturally.

Display sections in the following order:

1. **Overview** — submitted summary plus problem statement integrated under a proper `Problem addressed` sublabel if needed.
2. **Objectives** — student's project objectives.
3. **Methodology** — student steps/procedures.
4. **Results** — findings and observations.
5. **Conclusion** — learning and outcome.
6. **References / Acknowledgements** — only if present, same panel pattern or simple text block.
7. **Project Gallery / Report** — only if additional images or PDF are present, visually simple and consistent.

Additional bottom actions: `Report Project` understated link; optional related projects by same category **only after** all submitted content and only if data exists (defer if time-constrained). The public project's main job is reading.

**Important corrections to screenshot:** replace all repeated generic science archive copy with actual section-specific content; use authentic uploaded photo matched to project and real author byline (if author configured). The screenshot title/category/image may not be semantically related; implementation must ensure content comes from one project's approved revision.

**Permissions:** always render only `projects.published_revision_id` for `projects.publication_state='published'`. Drafts, pending reviews, rejected versions and owner-only files must never leak through this route. Unknown/unpublished -> 404 to guests. For public image/PDF access use authorization-checked time-limited links, not private raw Storage keys.

**SEO:** meaningful `<title>`, description from summary, canonical URL, Open Graph metadata if safe; stable slug across revisions. Do not index unpublished or private routes.

---
## 5. MISSING SCREENS — EXTEND THE SAME VISUAL LANGUAGE

All screens absent from screenshots must **look like natural continuations** of the provided designs. Use same site header and palette, light-grey field fills, crisp black headings, black primary buttons, low-elevation cards, normal spacing, and readable forms. No unrelated colorful dashboard template or library-default purple controls. On private pages, keep a restrained secondary navigation or sidebar only when helpful.

### A01. Signup (`/signup`)

**Layout:** shared header; narrow centered form card or plain form column (~400–460px), generous white margins; top heading `Create your account`; short supporting sentence; vertically stacked fields.

**Fields:** Email, Password, Confirm password. Optionally offer a standard check link to Terms and Privacy, but do not insert onboarding surveys. Submit CTA `Create Account` black; below `Already have an account? Log in`. No location, school, age, date of birth, or guardian inputs.

**Logic:** Supabase Auth email/password. Input validation, password strength requirements per configured Auth settings, proper loading state, duplicate/rate-limit/network failure responses, optional verification-email confirmation screen only if provider requires it. Successful onboarding → `/dashboard` or validated internal `next`. New users always role `student`.

### A02. Login (`/login`)

**Layout:** same centered form style as signup. Heading `Welcome back`; email, password, `Forgot password?` link; black `Log in` button; `Create account` link. No social logins required.

**Logic:** authenticate server/session correctly; if already authenticated, redirect to requested safe return route or dashboard. For an admin, allow appropriate admin default route. Never reveal whether an email exists when it would be inappropriate; do not let `next` point to external URLs.

### A03. Password reset (`/forgot-password`, `/reset-password`)

Simple two-step flow in the same layout: request reset link, show confirmation regardless of account enumeration, validate reset token with Supabase, enter new password, success → login. Recover gracefully from expired or invalid reset links.

### S01. Student dashboard (`/dashboard`)

**Design:** white background, shared header, left-aligned `My Projects` heading + black `+ Create Project` button; compact light-grey metric cards (small counts only), followed by table/list of student projects. Must not resemble enterprise analytics SaaS with charts/gradients.

**Main structure:**

```text
My Projects                                   [+ Create Project]
Manage the projects you've shared or drafted.

[All Projects  4]  [Published  2]  [Under Review  1]

[My Projects]   [Saved Projects]

[Project cover]  Title             [Draft]             [Continue editing]
[Project cover]  Title             [Pending Review]    [View status]
[Project cover]  Title             [Published]         [View project] [Edit]
```

**Behaviour:** filters/tabs `All`, `Drafts`, `In Review`, `Published`; sorting newest updated first. Metrics derived from database (not static). A published project with a pending new revision shows `Published · Update under review`, not an inaccurate single status. Project actions are constrained by current state.

**Empty state:** `You haven't published a project yet` / `Start with your first science project.` + create CTA. For projects only in draft, don't say published.

**Saved Projects tab:** navigates to `/dashboard/saved`, matching subtle tab visual, using the shared ProjectCard to show bookmarked *still-public* projects.

### S02. Saved projects (`/dashboard/saved`)

Header `Saved Projects`, lightweight explanation, same card grid as discover (3–4 depending on viewport), with filled bookmark icons. Student can unsave. Saving a project never grants access to unpublished content; if a project is unpublished its bookmark record may remain privately but it must not display project details or image. Prefer filter out unavailable saved projects, optionally show a generic `Unavailable project` entry without content.

### S03. Create project (`/dashboard/projects/new`)

Use a student-friendly structured editor, *not* a dense all-fields-on-one-page form. Shared header; large page title `Publish a Project`; subtitle `Document your science fair project for others to learn from.`; 4-step wizard, a small step progress indicator, and form content in one white/very-light bordered panel. Match screenshot's neutral black/grey controls.

**Step sequence (MVP):**

1. **Overview** — project title, category, completion year, short summary, optional display name/pseudonym, optional tags.
2. **Project Research** — problem statement, objectives, methodology, results, conclusion, optional references/acknowledgements.
3. **Media** — cover image, additional images, optional PDF (full media specification below).
4. **Review & Submit** — preview all information, originality checkbox/declaration, validation errors, `Submit for Review` action.

**Form layout:** labels above light-grey inputs/textareas; clear placeholder hints; single column on mobile, optional paired short fields on desktop; generous vertical spacing, modest border-radius. Primary `Continue`/`Submit` black, secondary `Back`/`Save Draft` grey. Show `Draft saved` status accurately, only after successful persistence.

**Save behaviour:** create draft record when first entering editor or after first explicit save; support repeated saves and reopening. Draft can be incomplete. On submit, validate all mandatory content server-side. Never submit duplicate requests during in-flight mutation.

### S04. Edit draft (`/dashboard/projects/[id]/edit`)

Exactly same editor as create, hydrated with the student's own draft data. Unsaved-change warning when needed, server-side ownership checks, helpful field-level errors. Draft editor cannot mutate a submitted revision.

For a prior submission returned as `changes_requested` or `rejected`, `Make Changes` action creates **a new draft revision** copied from the old immutable revision. For a published project, `Update Project` creates a new draft while the public approved revision remains untouched.

### S05. Media editor step (`?step=media`) — high-priority missing screen

**This page is explicitly required to flow from the screenshots' photo-first card style.**

Recommended on-screen layout:

```text
Publish a Project                           Step 3 of 4
Overview — Research — [Media] — Review

Project Images
Add photos so readers can understand your experiment or prototype.

┌─────────────────────────────────────────────┐
│   +  Upload Cover Image                     │
│   JPEG, PNG or WebP · max 5 MB              │
└─────────────────────────────────────────────┘

[cover thumbnail]  filename.jpg       [Make Cover] [Remove]
[thumbnail]        apparatus.jpg      [Make Cover] [Remove]
[thumbnail]        experiment.jpg     [Make Cover] [Remove]

Additional Photos      [+ Add Photos]
Report (optional)      [Upload PDF]   filename.pdf [Remove]

[Back]                  [Save Draft] [Continue]
```

**Media rules:**

- Up to **6 images total** (not 6 extras + cover), max **5 MB per image**. Allow JPG/JPEG, PNG, WebP.
- Optional **1 PDF report** max **15 MB**.
- A cover photo is recommended but not mandatory. If none exists, show the same neutral fallback in public cards/detail.
- Grid/thumbnail preview after upload; single `Make Cover` action, reordering through small accessible controls if feasible; optional alt text field for meaningful photo description.
- On upload: validate allowed extension, MIME signature and size server-side; show progress, success, cancel/retry and failure. Malformed or unsafe media must not become public.
- Use private Supabase Storage bucket(s). Do not put unreviewed photos in a public bucket even though cards use images.
- Delete old draft media safely and only when no published revision references it. Use unique immutable storage keys per revision; never overwrite existing approved assets.
- Removing an image updates the draft and avoids leaving accessible orphan files; best-effort cleanup if storage operations fail.
- For a copied revision, copy media to new keys or use an immutable versioned asset strategy; new draft edits may not change approved media.
- No video upload or video hosting in MVP. No external embed features required.

### S06. Review / preview (`/dashboard/projects/[id]/preview`)

Use the **same ProjectDetail renderer** as the public detail page, plus an editor-only slim top strip: `Preview · Not public yet`, `Back to Edit`, and `Submit for Review` when eligible. Present all sections and images as they will appear. Missing required fields show a short error summary linking to the appropriate editor step. Show originality/acknowledgment checkbox and clear visibility notice.

**Submit action:** atomic `draft -> pending_review`; capture `submitted_at`; freeze revision contents and media references; route to project status. If validation fails, remain on preview with actionable errors, preserving draft.

### S07. Project status (`/dashboard/projects/[id]`)

White page with title and status chip, compact status explanation, revision/date info, any administrator feedback in a light-grey panel, and context-appropriate actions.

| Current revision state | UI explanation | Actions |
|---|---|---|
| `draft` | Not submitted | Continue editing, Preview, Delete draft |
| `pending_review` | Submitted and awaiting review | View submitted snapshot; no editing this revision |
| `changes_requested` | Changes needed before publication | Read reason, Make changes (new draft) |
| `rejected` | This version was not approved | Read feedback, Create revised version (if allowed) |
| `approved` | This version is published | View public page, Update project |
| `unpublished` (project state) | Public access removed | Read appropriate status, contact support/request review |

For an approved public project with a pending new revision, render both labels: **Public version: Published** and **Update: In Review**. Do not imply the public version has changed before approval.

### S08. Account settings (`/settings`)

Simple `Account Settings` screen, aligned form fields; update `display_name` or pseudonym, optionally display email from Auth, provide password change flow and logout. Never allow self-promotion to admin, location fields, or age/consent forms. Provide clear request pathway for account/data removal, handled according to relevant policy.

### M01. Admin review queue (`/admin/reviews`)

Still follow white/light-grey/black design, but optimize for efficient moderation.

**Structure:** header `Project Reviews`, three modest statistic tiles (`Pending`, `Approved`, `Returned`), status tabs and search, compact responsive list/table of submissions: project title, category, student byline/ID safe to admin, submitted date, status, `Review` action. On narrow screens stack data in plain list cards.

**Logic:** queued revisions only, oldest pending first; proper pagination; admin-only server and DB enforcement. Do not show made-up 324 counts or false usage metrics.

### M02. Admin review detail (`/admin/reviews/[revisionId]`)

Use public **ProjectDetail** rendering for the submitted (not-yet-public) snapshot, with a small admin-only moderation bar and attachment inspection. At the end or in an unobtrusive side panel show:

- `Approve` (black primary) — approve and publish revision after checks.
- `Request Changes` (grey) — explanation required; student sees feedback.
- `Reject` (destructive secondary) — reason required.
- Existing review decision, if any, becomes read-only; prevent duplicate review.

Admin sees original uploaded files after server authorization, but no media link should leak in public queries. Approving attaches the correct revision to `published_revision_id` transactionally and records audit/review events.

### M03. Category management (`/admin/categories`)

Simple list/table of category name, slug, number of approved projects, active state, reorder controls, edit/add category actions. Allow deactivation instead of deleting categories with published projects. Use the same filled-grey text inputs and black CTA. Category slugs should remain stable after publishing when practical.

### M04. Content reports (`/admin/reports`)

List incoming reports, project reference, reason, creation time, status; detail area with report information and project link; resolve/dismiss/unpublish controls. Keep reporter identity/private details inaccessible to other students and public clients. Rate-limit guest reports. Log moderator action.

### M05. Published project management (`/admin/projects`)

Search currently published projects, view approved version, and initiate unpublication with a confirmation and required reason. Unpublication must hide public text, cards, images/PDF links via authorization checks. Do not hard-delete archive history to accomplish unpublication.

### I01. Info pages and missing UX states

- `/about`: short mission and how the archive works; same typography/header/footer.
- `/guidelines`: project completeness, allowed photos, originality and safety guidelines.
- `/privacy`, `/terms`: real reviewed policy copy before release; until then use a clearly marked review-required draft rather than claiming full legal compliance.
- Reusable `404` with return to Discover; global error boundary with retry link; form error summaries; empty search state; offline/network retry text; loading skeletons approximating actual card dimensions.
- If no projects exist, homepage still shows real hero and empty browse area rather than fictional card data.

---

## 6. CONTENT MODEL — EXACT PROJECT FIELDS

### 6.1 Required at submission

| Field | Description | UI step | Validation guideline |
|---|---|---|---|
| Title | Recognizable, precise project title | Overview | 8–120 characters |
| Category | Exactly one primary science category | Overview | Must refer to active category |
| Completion year | When experiment/project was completed | Overview | Integer between 2000 and current year (configurable lower bound) |
| Summary | Succinct overview of the work | Overview | 50–600 characters |
| Problem statement | Challenge/research question | Research | Nonempty meaningful text |
| Objectives | What the student aimed to achieve | Research | Nonempty meaningful text |
| Methodology | Process, steps, materials as applicable | Research | Nonempty meaningful text |
| Results | Actual findings/outcomes | Research | Nonempty meaningful text |
| Conclusion | What was learned or achieved | Research | Nonempty meaningful text |
| Originality/credit assertion | Student confirms it is their work or collaborators are credited | Review | Required server-side at submit; record timestamp if storing |

### 6.2 Optional fields

| Field | Purpose |
|---|---|
| Author byline | Public preferred name/pseudonym, falls back to profile display name or `Student Author` |
| Tags | Up to 5 searchable keywords |
| References | Sources and acknowledgments |
| Cover image | Best project representation; default if absent |
| Additional images | Experiment, apparatus, progress and results |
| PDF report | Optional full writeup |

No location, school, province, or age fields. Do not add them “for analytics.”

### 6.3 Category seeds

`Biology`, `Chemistry`, `Physics`, `Computer Science`, `Engineering`, `Agricultural Science`, `Environmental Science`, `Mathematics`. The screenshot's `Energy & Sustainability` chip may be represented by Environmental Science / Engineering or added as a category only if explicitly configured by an admin. Don't hardcode category labels per screenshot.

---
## 7. DATABASE SCHEMA — POSTGRESQL + SUPABASE

Use Supabase Auth for identities (`auth.users`) and **nine application tables** in PostgreSQL. Eight originate in the previous MVP; **`saved_projects` is new** solely to make the screenshot's bookmark icon functional.

### 7.1 Entity relationship summary

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : account
  PROFILES ||--o{ PROJECTS : owns
  PROFILES ||--o{ SAVED_PROJECTS : saves
  PROJECTS ||--o{ SAVED_PROJECTS : bookmarked
  PROJECTS ||--o{ PROJECT_REVISIONS : versions
  PROJECT_REVISIONS ||--o{ PROJECT_MEDIA : uploads
  CATEGORIES ||--o{ PROJECT_REVISIONS : classifies
  PROJECT_REVISIONS ||--o| MODERATION_REVIEWS : decision
  PROJECTS ||--o{ CONTENT_REPORTS : reported
  PROFILES ||--o{ AUDIT_EVENTS : performs
```

### 7.2 Enumerated states / constrained values

- `user_role`: `student`, `admin`.
- `account_status`: `active`, `suspended` (if included; default active).
- `publication_state`: `not_published`, `published`, `unpublished`.
- `revision_status`: `draft`, `pending_review`, `changes_requested`, `approved`, `rejected`.
- `media_type`: `image`, `report_pdf`.
- `media_validation_status`: `pending`, `accepted`, `blocked`.
- `moderation_decision`: `approved`, `changes_requested`, `rejected`.
- `report_reason`: `privacy`, `copyright`, `unsafe`, `spam`, `other`.
- `report_status`: `open`, `resolved`, `dismissed`.

Use Postgres ENUMs or check constraints consistently. Do not use a mutable string field to bypass validated transitions.

### 7.3 Table: `profiles`

| Column | Type | Meaning / constraints |
|---|---|---|
| `id` | `uuid PK references auth.users(id)` | Identifies authenticated user |
| `display_name` | `varchar(60) null` | Optional public pseudonym |
| `role` | `user_role not null default 'student'` | Trusted server/admin writes only |
| `account_status` | `account_status not null default 'active'` | Optional suspension state |
| `created_at` | `timestamptz default now()` | |
| `updated_at` | `timestamptz default now()` | |

Never copy passwords to this table; email address is managed by Auth. New signups are always students; never allow users to set role via their profile update endpoint. Public profile queries should not expose private identity data. Public project byline is a snapshot on an approved revision.

### 7.4 Table: `categories`

| Column | Type | Meaning / constraints |
|---|---|---|
| `id` | `uuid PK default gen_random_uuid()` | |
| `name` | `varchar(80) not null` | Unique case-insensitive preferred |
| `slug` | `varchar(100) not null unique` | Stable URL value |
| `description` | `text null` | |
| `icon_name` | `varchar(60) null` | Design-system icon key |
| `display_order` | `smallint not null default 0` | |
| `is_active` | `boolean not null default true` | New project choices |
| `created_at`, `updated_at` | `timestamptz` | |

Category counts must be computed against the *published approved revision* only; no static number copied from screenshots.

### 7.5 Table: `projects` — permanent project record

| Column | Type | Meaning / constraints |
|---|---|---|
| `id` | `uuid PK default gen_random_uuid()` | |
| `owner_id` | `uuid not null FK profiles(id)` | Set from server auth; immutable |
| `slug` | `varchar(180) unique not null` | Collision-resistant stable permalink |
| `publication_state` | `publication_state not null default 'not_published'` | Admin-controlled |
| `published_revision_id` | `uuid null FK project_revisions(id)` | Current approved visible snapshot |
| `first_published_at` | `timestamptz null` | |
| `last_published_at` | `timestamptz null` | Sort `Latest` |
| `created_at`, `updated_at` | `timestamptz` | |

**Invariants:** `published_revision_id` must belong to the same project and have approved status; if state is `published`, pointer must be non-null and valid. Add its FK **after** creating revisions to resolve the cyclic dependency. Slugs stay stable across title changes.

### 7.6 Table: `project_revisions` — editable drafts and immutable submissions

| Column | Type | Meaning / constraints |
|---|---|---|
| `id` | `uuid PK default gen_random_uuid()` | |
| `project_id` | `uuid not null FK projects(id)` | |
| `revision_no` | `integer not null` | `unique(project_id, revision_no)` |
| `status` | `revision_status not null default 'draft'` | |
| `title` | `varchar(120) not null default ''` | May be empty while draft |
| `category_id` | `uuid null FK categories(id)` | Required on submission |
| `project_year` | `smallint null` | Required on submission |
| `summary` | `text not null default ''` | |
| `problem_statement` | `text not null default ''` | |
| `objectives` | `text not null default ''` | |
| `methodology` | `text not null default ''` | |
| `results` | `text not null default ''` | |
| `conclusion` | `text not null default ''` | |
| `references_text` | `text null` | |
| `tags` | `text[] not null default '{}'` | Normalize and cap at 5 |
| `author_byline` | `varchar(80) null` | Public after approval only |
| `originality_attested_at` | `timestamptz null` | Set at submit if declaration confirmed |
| `submitted_at` | `timestamptz null` | Submission event |
| `created_at`, `updated_at` | `timestamptz` | |

**Editing rule:** student may change only their own `draft` revision through a vetted server operation. After submission, freeze content. A new draft revision is created when making changes to a returned/rejected/published project. Provide unique `project_id + revision_no` and prevent multiple conflicting in-flight review submissions per project.

### 7.7 Table: `project_media`

| Column | Type | Meaning / constraints |
|---|---|---|
| `id` | `uuid PK` | |
| `revision_id` | `uuid not null FK project_revisions(id)` | |
| `media_type` | `media_type not null` | `image` or `report_pdf` |
| `storage_key` | `text not null unique` | Path in private Storage bucket |
| `original_filename` | `text not null` | Sanitize for display |
| `mime_type` | `varchar(100) not null` | Server-validated |
| `size_bytes` | `bigint not null check(size_bytes > 0)` | |
| `alt_text` | `text null` | |
| `is_cover` | `boolean not null default false` | Applies to image |
| `sort_order` | `smallint not null default 0` | |
| `validation_status` | `media_validation_status not null default 'pending'` | Must be accepted before public display |
| `created_at` | `timestamptz default now()` | |

Use partial unique indexes for at most one cover image and one PDF per revision. Enforce six-image limit transactionally or in trusted server logic. The database must never expose raw Storage keys in public DTOs.

### 7.8 Table: `saved_projects` — functional screenshot bookmarks

| Column | Type | Meaning / constraints |
|---|---|---|
| `user_id` | `uuid not null FK profiles(id)` | Owner of saved list |
| `project_id` | `uuid not null FK projects(id)` | Saved project |
| `created_at` | `timestamptz not null default now()` | Date saved |

`PRIMARY KEY(user_id, project_id)` prevents duplicate saves. Add index `(user_id, created_at desc)`. Only authenticated owners can read/insert/delete their own rows. A bookmark reference is not permission to read an unpublished project. When a public project becomes unpublished, Saved Projects hides its content and any media.

### 7.9 Table: `moderation_reviews`

| Column | Type | Meaning / constraints |
|---|---|---|
| `id` | `uuid PK` | |
| `revision_id` | `uuid not null unique FK project_revisions(id)` | One decision per submitted snapshot |
| `admin_id` | `uuid not null FK profiles(id)` | Trusted admin identity |
| `decision` | `moderation_decision not null` | |
| `feedback` | `text null` | Required for rejected/changes requested |
| `reviewed_at` | `timestamptz not null default now()` | |

Append-only review history. If resubmission occurs, it is a *different* revision with its own record. Never overwrite the old decision.

### 7.10 Table: `content_reports`

| Column | Type | Meaning / constraints |
|---|---|---|
| `id` | `uuid PK` | |
| `project_id` | `uuid not null FK projects(id)` | |
| `reporter_id` | `uuid null FK profiles(id)` | Null for guest reports |
| `reason` | `report_reason not null` | |
| `details` | `text null` | Sanitize and length limit |
| `status` | `report_status not null default 'open'` | |
| `resolved_by` | `uuid null FK profiles(id)` | |
| `created_at` | `timestamptz default now()` | |
| `resolved_at` | `timestamptz null` | |

Untrusted reports are rate-limited and never publicly enumerable. Student authors must not see confidential reporter information.

### 7.11 Table: `audit_events`

| Column | Type | Meaning / constraints |
|---|---|---|
| `id` | `uuid PK` | |
| `actor_id` | `uuid null FK profiles(id)` | Null for system actions |
| `action` | `varchar(80) not null` | e.g. `revision.submitted` |
| `subject_type` | `varchar(50) not null` | e.g. `project` / `revision` |
| `subject_id` | `uuid not null` | |
| `metadata` | `jsonb not null default '{}'` | Only non-sensitive metadata |
| `created_at` | `timestamptz default now()` | |

Server/admin-only inserts; audit entries are append-only. No passwords, private access tokens, or uploaded documents in metadata.

### 7.12 Essential indexes and constraints

- `projects(owner_id, updated_at DESC)` for My Projects.
- `projects(publication_state, last_published_at DESC, id)` for public browse.
- `projects(slug)` unique.
- `project_revisions(project_id, revision_no DESC)` unique.
- `project_revisions(status, submitted_at ASC)` for admin queue.
- `project_revisions(category_id, project_year)` for browse filtering.
- `project_media(revision_id, sort_order)` and partial unique indexes for cover and PDF.
- `saved_projects(user_id, created_at DESC)` + composite primary key.
- `content_reports(status, created_at)` for moderation.
- Full-text GIN index or equivalent on project revision title/summary/tags, with SQL parameters properly bound and approved-only public query joining via the published-revision pointer.

### 7.13 Data-access model and DTO rules

- Public project query joins `projects` with `project_revisions` **using `projects.published_revision_id`**, not `MAX(revision_no)`.
- Filters and counts use the approved revision category and year.
- Public DTO includes safe fields only: slug, title, category, summary, year, public byline, approved cover URL (short-lived), public article sections, approved optional media.
- Owner DTO includes project/revision statuses, draft content and review feedback; can be used only by owner or admin.
- Admin DTO includes review/management fields; admin is server-verified.
- Never expose private `profiles` email, password, internal Storage key, other students' drafts, raw report details, or audit data in public APIs.

---

## 8. PUBLISHING, EDITING AND MODERATION STATE MACHINE

### 8.1 Project and revision lifecycle

```text
Student creates project → Project(publication_state = not_published)
                         → Revision #1(status = draft)

Student submits → Revision #1(status = pending_review; submitted_at set)

Admin APPROVES → Revision #1(status = approved)
              → Project(publication_state = published,
                         published_revision_id = #1,
                         first_published_at set)

Admin REQUESTS CHANGES → Revision #1(status = changes_requested)
                       → Student creates Revision #2(draft) from #1
                       → Student edits and submits #2 for review

Admin REJECTS → Revision #1(status = rejected)
              → Student sees reason; may create new revised snapshot when allowed

Already published project → Student creates Revision #N(draft)
                          → #N pending_review
                          → Previous approved revision stays PUBLIC
                          → Admin approves #N
                          → Published pointer changes atomically to #N

Admin UNPUBLISHES → publication_state = unpublished
                  → Public article/search/media endpoint stops serving content
```

### 8.2 Transaction and idempotency rules

- Admin decisions only when revision currently `pending_review`; verify same state in transaction with row lock or equivalent CAS.
- Persist moderation record, status transition, audit event and public pointer update **atomically**.
- Double-clicking `Approve` or concurrent admin actions must not double-review or corrupt project pointer. Return stable already-processed response or conflict.
- Submission must validate content and accepted media; reject repeat submissions if status already pending.
- Enforce submitted revisions/media immutable, even if an attacker directly calls API.
- Review decision is attached to exact revision; feedback survives subsequent revisions.
- On unpublish, reject further public queries and new media authorizations immediately; already issued signed file URLs may live until TTL expires, so keep TTL short.

### 8.3 Status labels for UI

- `draft` → `Draft` (grey)
- `pending_review` → `Under Review` (grey/dark)
- `changes_requested` → `Changes Requested` (amber or neutral icon/text)
- `rejected` → `Rejected` (muted red)
- `approved` + project published → `Published` (subtle green success)
- `unpublished` → `Unpublished` (neutral/dark)

Color is secondary; pair it with readable text/icon to avoid color-only meaning.

---

## 9. AUTHENTICATION, AUTHORIZATION AND SECURITY

### 9.1 Auth conventions

- Supabase Auth email + password; email confirmation if configured is normal, not specialized age/consent onboarding.
- SSR-safe cookie/session handling via current official `@supabase/ssr` guidance; verify server identity for sensitive actions, do not rely only on client state.
- Admin role stored in privileged database state or trustworthy app metadata; `user_metadata` is user-editable and **not acceptable for authorization**.
- Expose a safe admin-bootstrap script/process, not an admin signup button.
- Validate account status on writes; server decides owner/actor IDs.

### 9.2 Row Level Security (RLS)

Enable RLS for all exposed application tables. Restrict grants, policies and view security consistently. General policy intent:

| Table | Guest read | Student access | Admin access |
|---|---|---|---|
| `profiles` | No blanket public SELECT | Own safe fields only; can't edit `role` | Privileged management |
| `categories` | Active public categories | Same read | Create/update/deactivate |
| `projects` | Published rows only | Own rows + published others; draft create/update only through trusted code | Review and publication changes |
| `project_revisions` | Current approved published revisions only | Own revisions + public ones; edit own drafts only | Review all relevant revisions |
| `project_media` | Metadata for approved public revision only | Own media + public accepted media | Review access |
| `saved_projects` | None | Own rows only | No general need |
| `moderation_reviews` | None | Feedback on own revisions only | Review rows/actions |
| `content_reports` | None | No enumeration | Manage reports |
| `audit_events` | None | None | Restricted read/insert via trusted operations |

**Do not implement broad `TO authenticated` policies that expose all students' rows.** Combine ownership with `auth.uid()` and scoped predicates, or keep protected mutations in server-side functions with carefully reviewed privileges. `UPDATE` must have `USING` and `WITH CHECK`, and any selected rows must be allowed by appropriate SELECT policies. Avoid unsafe `SECURITY DEFINER` helpers placed in publicly exposed schemas.

**Illustrative ownership policy shape (adapt to real schema):**

```sql
create policy "read own bookmarks"
on public.saved_projects
for select to authenticated
using (user_id = (select auth.uid()));

create policy "insert own bookmarks"
on public.saved_projects
for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "delete own bookmarks"
on public.saved_projects
for delete to authenticated
using (user_id = (select auth.uid()));
```

Authorize bookmark creation only if the target project is currently published. If implementing with direct RLS insertion, add a published-target check on INSERT; if using a server endpoint, verify publication there and also preserve ownership RLS. Account role must be server-controlled, not editable through a student UPDATE policy.

If a database view serves public project DTOs, do not assume it automatically preserves RLS. In Postgres versions supporting it, use `security_invoker=true` or restrict view grants and use properly authorized server queries.

### 9.3 Media storage safety

- Create private storage bucket e.g. `project-media` (or separate `project-images-private` / `reports-private` if convenient).
- Example path: `{ownerId}/{projectId}/{revisionId}/{randomMediaId}.webp` or `.pdf`.
- Upload allowed only to owner-controlled draft and approved file types/limits. Storage permissions must not allow a student to write into another student's prefix.
- Serving: backend checks public approval or private ownership/admin review, then returns short-lived signed URL; do not expose all draft media by using a global public bucket.
- Approved cover and images may be displayed to anonymous visitors after safe authorization, with caching strategy that respects unpublication. Be conscious that signed URLs already issued remain usable until expiration.
- Confirm actual file signature/MIME and size; PDF safety/malware checks or quarantine; metadata stripping for images where feasible; no arbitrary SVG/HTML uploads.
- Content may contain personal data inside PDFs/photos; provide reporting/removal route and document moderation process.

### 9.4 Security and privacy fundamentals

- Rate-limit login-sensitive endpoints, reporting, uploads, and spam-prone submissions as feasible.
- Sanitize/render student text safely: no unsanitized HTML; display line breaks correctly.
- Parameterize all queries; no dynamic raw SQL from user search fields.
- Never include server secret keys in `NEXT_PUBLIC_` variables.
- Protect API routes and server actions independently of whether buttons are hidden in UI.
- Log only non-sensitive event metadata. Add error monitoring compatible with the environment.
- Terms/privacy and applicable compliance requirements require owner review before public launch, even though no age/consent workflow is included in this brief.

---

## 10. FILTER, SEARCH, COUNT, SORT AND SAVES BEHAVIOUR

### 10.1 Query algorithm

A public result row is eligible when:

1. Parent project `publication_state = 'published'`;
2. `published_revision_id` non-null and matches a revision on same project;
3. Revision is `approved`;
4. It satisfies optional text/category/year filters;
5. Pagination and sort applied deterministically.

Use database filtering, **not** fetching all projects and then filtering in the browser. All controls update URL state and server results. Page size default **12**. If 12 projects render 3x4 when sidebar closed, sidebar-open view reflows those same results into 4x3.

### 10.2 Input semantics

- Search by project title, summary and tags. Support case-insensitive text search; Postgres full-text search or indexed fallback.
- Multi-select categories via sidebar checkboxes (OR within category dimension).
- Multi-select years via sidebar checkboxes (OR within year dimension).
- Combine search + category + year with AND.
- Dropdown can provide single primary category selection; synchronize its selection with sidebar controls.
- Default sort newest by `last_published_at DESC` with stable ID tie-breaker; `Oldest` and `Title A–Z` optional. `Relevance` only with actual query.
- No-match state says `No projects match your filters` and provides `Clear filters`.
- A category page keeps its category context when clearing filters.
- Counts derived from approved public content and consistently worded. Don't hardcode a number merely because screenshot has 324.

### 10.3 Bookmark behaviour

- Click outline bookmark on a published project when logged in → insert saved row, icon fills, show subtle toast `Saved to your projects` (or `Added to saved projects`). Click again → delete row and icon returns outline.
- Saved state is hydrated efficiently for the signed-in viewer; no N+1 query per card. Guest requests never require login to browse.
- Clicking bookmark while logged out → redirect to `/login?next=...` or open auth modal matching current design; after login it can either return to card and require repeat click, or complete a validated pending save action with clear feedback. Avoid insecure arbitrary redirect.
- `Saved Projects` page uses same cards, excluding any currently unpublished content.
- Don't imply bookmarks are public or social engagement. No bookmark count on cards.

### 10.4 Pagination and URL examples

```text
/                          homepage latest approved records
/discover?q=water
/discover?category=biology&year=2026
/discover?category=biology,chemistry&year=2024,2025&sort=latest&page=2
/categories/biology?year=2025&sort=title-asc
/projects/solar-mobile-charger-abc123
/dashboard/saved
```

Apply URL updates with appropriate browser history behaviour. Validate known categories and bounds. Invalid sort/year/category values are ignored safely or yield controlled errors, never crashes.

---
## 11. BACKEND/API CONTRACTS

Use typed, authenticated server actions or Next.js Route Handlers. Endpoints below are a suggested reference contract, not permission to expose privileged tables directly. If server actions replace endpoints, maintain the same validation/authorization behaviour.

### 11.1 Public endpoints

| Method | Path | Behaviour |
|---|---|---|
| `GET` | `/api/projects` | Approved-public page with q/category/year/sort/page, total count |
| `GET` | `/api/projects/[slug]` | Approved-public detail, sections, safe media info |
| `GET` | `/api/categories` | Categories and optional approved-project counts |
| `GET` | `/api/categories/[slug]/projects` | Category-scoped approved results |
| `GET` | `/api/media/[id]/access` | Authorization-checked short-lived URL (guest allowed only if published/approved) |
| `POST` | `/api/projects/[id]/reports` | Rate-limited, validated abuse report; no enumeration |

**Example `GET /api/projects` response** (illustrative structure, not source for fake records):

```json
{
  "items": [
    {
      "id": "<uuid>",
      "slug": "solar-powered-charger-4g7k",
      "title": "Solar-Powered Mobile Phone Charger",
      "summary": "A prototype exploring small-scale solar charging.",
      "category": { "slug": "engineering", "name": "Engineering" },
      "projectYear": 2026,
      "cover": { "url": "<short-lived-authorized-url>", "alt": "Charging prototype" },
      "publishedAt": "<ISO timestamp>"
    }
  ],
  "page": 1,
  "pageSize": 12,
  "total": 1,
  "totalPages": 1
}
```

The example is a *contract sketch*. Don't insert it as a real student-submitted project.

### 11.2 Student endpoints

| Method | Path | Behaviour |
|---|---|---|
| `GET` | `/api/me/projects` | Own projects and latest statuses |
| `POST` | `/api/projects` | Create draft project owned by session user |
| `GET` | `/api/me/projects/[id]` | Own project, draft, status, moderation feedback |
| `PATCH` | `/api/projects/[id]/draft` | Validate and save own current draft only |
| `POST` | `/api/projects/[id]/revisions` | Start next draft from selected prior version |
| `POST` | `/api/projects/[id]/submit` | Validate and submit own draft to moderation |
| `DELETE` | `/api/projects/[id]/draft` | Delete **unsent** draft safely if business logic allows |
| `POST` | `/api/media/upload-intent` | Validate owner+draft and request private upload |
| `DELETE` | `/api/media/[id]` | Remove media from own mutable draft only |
| `GET` | `/api/me/saved` | My saved, still-public projects |
| `POST` | `/api/me/saved` | Save a currently published project |
| `DELETE` | `/api/me/saved/[projectId]` | Unsave project |
| `PATCH` | `/api/me/profile` | Update own display name, not role |

### 11.3 Admin endpoints

| Method | Path | Behaviour |
|---|---|---|
| `GET` | `/api/admin/reviews` | Paginated moderation queue |
| `GET` | `/api/admin/reviews/[revisionId]` | Full submission + safe media inspection |
| `POST` | `/api/admin/reviews/[revisionId]/decision` | Atomic approve/request changes/reject; required feedback if applicable |
| `POST` | `/api/admin/projects/[id]/unpublish` | Securely remove public availability with required reason |
| `POST/PATCH` | `/api/admin/categories` | Maintain categories |
| `GET` | `/api/admin/reports` | View confidential incoming reports |
| `POST` | `/api/admin/reports/[id]/resolve` | Resolve or dismiss report; audit |

### 11.4 Error contract

Use consistent `400` invalid input, `401` unauthenticated, `403` forbidden, `404` nonexistent/not visible, `409` state conflict, `413` upload too large, `429` rate limited, `500` unexpected errors. Do not distinguish another student's private project as existing through verbose error messages. Form clients surface helpful field messages for legitimate input errors.

---

## 12. RECOMMENDED STACK AND REPO STRUCTURE

### 12.1 Technology choices

- **Next.js App Router** + React, server rendering for public SEO pages as appropriate.
- **TypeScript strict**.
- **Tailwind CSS**, preferably with tokens in a shared stylesheet. shadcn/ui or a small accessible primitive library may be used *if restyled to the screenshot*, not as its own visual language.
- **Supabase Auth** for email/password; **Supabase PostgreSQL** for relational data; **Supabase Storage** for image/PDF assets.
- Supported current **Supabase SSR** integration for cookie/session management.
- **Zod** (or equivalent) server validation.
- `lucide-react` for restrained icons (or existing icon package), including filter, chevron, bookmark, document, share.
- **Playwright** for critical full-flow acceptance, with component/unit/integration tests compatible with repo.

Use current compatible stable versions and pin them with a lockfile. Check official docs before implementation, since Supabase and Next.js change.

### 12.2 Suggested repository tree

```text
app/
  (public)/
    page.tsx                        # Hero + toolbar + 4-col grid
    discover/page.tsx               # Grid & expandable filters
    categories/page.tsx             # Category index
    categories/[slug]/page.tsx      # Category results grid
    projects/[slug]/page.tsx        # Split hero + research sections
    about/page.tsx
    guidelines/page.tsx
    privacy/page.tsx
    terms/page.tsx
  (auth)/
    login/page.tsx
    signup/page.tsx
    forgot-password/page.tsx
    reset-password/page.tsx
  (student)/
    dashboard/page.tsx
    dashboard/saved/page.tsx
    dashboard/projects/new/page.tsx
    dashboard/projects/[id]/page.tsx
    dashboard/projects/[id]/edit/page.tsx
    dashboard/projects/[id]/preview/page.tsx
    settings/page.tsx
  (admin)/
    admin/reviews/page.tsx
    admin/reviews/[revisionId]/page.tsx
    admin/categories/page.tsx
    admin/reports/page.tsx
    admin/projects/page.tsx
  api/...
  layout.tsx
  globals.css
components/
  layout/
    SiteHeader.tsx
    SiteFooter.tsx
    SiteContainer.tsx
    MobileNav.tsx
  browse/
    BrowseToolbar.tsx
    SearchField.tsx
    CategoryDropdown.tsx
    SortDropdown.tsx
    FilterSidebar.tsx
    FilterDrawer.tsx
    ProjectCard.tsx
    ProjectGrid.tsx
    BookmarkButton.tsx
    ResultsCount.tsx
    Pagination.tsx
  project/
    ProjectHero.tsx
    ResearchSection.tsx
    ProjectDetailView.tsx
    ProjectGallery.tsx
    ProjectReportLink.tsx
    ReportProjectAction.tsx
  editor/
    ProjectWizard.tsx
    WizardStepNavigation.tsx
    OverviewForm.tsx
    ResearchForm.tsx
    MediaUploader.tsx
    MediaPreview.tsx
    ReviewAndSubmit.tsx
    DraftSaveIndicator.tsx
  dashboard/
    ProjectStatusBadge.tsx
    StudentProjectList.tsx
    ReviewFeedback.tsx
  admin/
    ReviewQueue.tsx
    ReviewDecisionForm.tsx
    CategoryEditor.tsx
    ContentReportList.tsx
  ui/
    Button.tsx
    Input.tsx
    Textarea.tsx
    Badge.tsx
    Modal.tsx
    EmptyState.tsx
    LoadingSkeleton.tsx
lib/
  supabase/
    browser.ts
    server.ts
    admin.ts             # Only if needed, never client-importable
  auth/
  access/
  db/
  validation/
  search/
  media/
  utils/
supabase/
  migrations/
  seed.sql
scripts/
  bootstrap-admin.*
tests/
  unit/
  integration/
  e2e/
design-references/
  Main page.png
  Main page scrolled.png
  Category page.png
  Filter.png
  Project detail page.png
.env.example
README.md
```

When an existing repository already has an equivalent structure, integrate rather than duplicate. Only create `design-references/` when screenshot files are actually provided; the spec itself must remain fully usable without them.

### 12.3 Suggested `.env.example`

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Server only, only if privileged operations genuinely require it
SUPABASE_SECRET_KEY=

# Optional if notification emails are implemented
# EMAIL_PROVIDER_API_KEY=
```

Never commit real values. Use exact current naming supported by the installed Supabase version and its official documentation.

### 12.4 Data fetching and component reuse

- Single `ProjectCard` component reused by homepage, Discover, Category and Saved; pass safe project DTO and viewer saved state.
- Single `BrowseToolbar` shared by homepage, discover and category listing; responsive filter panel shared as well.
- Single `ProjectDetailView` for public approved content, student preview and admin review; inject different data sources/permissions, **not** public access to private snapshots.
- Server/query helpers implement public visibility once, reused by listing/count/search; avoid duplicate visibility rules that drift.
- Use memoization/caching carefully so edits/unpublishing invalidate previously cached public pages and access routes appropriately.

---

## 13. RESPONSIVE, PERFORMANCE, SEO AND ERROR STATES

### 13.1 Breakpoint plan

- `>=1200px` desktop: header full, hero centered, cards 4-wide closed / sidebar plus 3-wide open.
- `768–1199px`: 2–3 cards depending on filter/sidebar geometry. If sidebar too narrow, switch to drawer.
- `480–767px`: 2 card columns only if comfortably readable; use compact toolbar and mobile filter drawer.
- `<480px`: 1 card column, controls full width/scrollable, stacked detail hero and full-width research panels.

Treat these as design goals, not brittle exact breakpoints. Never allow horizontal scrolling of the overall page because fixed widths were copied from desktop screenshot.

### 13.2 Performance

- Responsive image variants, lazy-load images below first viewport.
- Prevent cumulative layout shifts by reserving card/hero image aspect ratios.
- Paginated SQL query rather than fetching whole archive.
- Use low-dependency widgets and compressed assets for slower connections in Zimbabwe.
- Avoid expensive client-side filter computation of the full public DB.

### 13.3 SEO

- Public project detail title + summary meta; canonical stable slug.
- Category detail meta; public sitemap includes currently published projects only.
- Do not index admin/dashboard/private status pages or drafts.
- Hide unpublished project after unpublish and invalidate caches/sitemaps.

### 13.4 Required empty/loading/error UX

| State | Expected screen |
|---|---|
| No approved projects anywhere | Screenshot hero remains; clear empty archive placeholder below toolbar |
| Search with no matches | `No projects match your search` + Clear filters |
| Category with 0 published | Category heading + reassuring empty state |
| No student projects | `Create your first project` CTA |
| No saved projects | `Projects you save will appear here` + Explore CTA |
| No pending admin reviews | `You're all caught up` message |
| Media upload fails | Error next to file with retry; never lose text changes |
| Connection lost | Clear retry control; preserve form state |
| Expired session | Safe login route; return to allowed page afterward |
| Invalid project slug/private project to guest | 404 or appropriate not-available page, no secret metadata leak |
| Duplicate moderator decision | Safe conflict state, no duplicate publication |

---

## 14. TEST PLAN AND SCREENSHOT VERIFICATION

### 14.1 Public UI fidelity checks (manual or screenshot comparison)

Use the provided reference screenshots as visual baselines and capture your own implementation at comparable viewport widths. Check **structure and proportions first**, not pixel-level perfection of arbitrary photo content.

**Homepage comparison:**

- Header location and size, logo + links, top border line.
- Hero centered with same visual weight and extensive white space.
- CTA order and styling (secondary grey, primary black).
- Grid toolbar shape and spacing.
- Four simple image-first cards per desktop row; 12 initial results if available.
- Scrolled view: cards continue directly under toolbar, no unrelated promotional section.

**Discover / Filter comparison:**

- Filter sidebar visible in expanded mode on left, light-grey panel.
- `Filters / Clear all` top row, Category/Year sections, checkboxes, horizontal separators.
- Main browse column aligns to right with three cards per row.
- Search input occupies largest toolbar width; dropdowns compact.

**Category comparison:**

- Centered large `Biology` category title (with fixture if no real Biology project in test environment).
- Real results count above grid.
- Toolbar and four-across grid match browse components.

**Project detail comparison:**

- Two-column introductory region, left title/body/byline/share, right cover.
- Correct light-grey small category chip.
- Full-width stacked grey panels with document icons, not accordions by default.
- Actual distinct Overview, Objectives, Methodology, Results, Conclusion data.

**Unpictured pages visual review:** signup, login, student dashboard, editor and admin screens look like the **same product**: neutral controls, same typography, same nav, plain cards/panels, no contrasting admin color system.

### 14.2 Unit tests

- Query parser handles unknown/duplicated/empty categories and years.
- Filter AND/OR semantics and stable sorting.
- Slug creation and collision suffix.
- Validation required fields and optional media limits.
- Allowed/forbidden state transitions, display status mapping.
- Saved toggle semantics and idempotency.
- Safe return-path validation.

### 14.3 Integration/security tests

- Supabase schema/migrations/seed run from scratch without error and are repeatable where intended.
- Anonymous access gets **only** currently published projects and accepted approved media.
- Student A cannot read/edit Student B's draft, files, review notes, or bookmarks.
- Student cannot promote to admin or call admin endpoints.
- No role escalation via user-editable metadata or request body.
- Submitting freezes revision; editing it fails.
- Published revision continues to render while a new draft/pending version exists.
- Concurrent admin decisions cannot publish twice or corrupt review history.
- Unpublishing immediately changes public query/search authorization.
- A saved link cannot bypass unpublication.
- Private media signed-link authorization properly checks ownership/current publication.

### 14.4 Full-flow end-to-end tests

1. Open public homepage without login; navigate to Discover; change search/category/year/sort; open a published project.
2. Toggle filter sidebar; verify 4→3 desktop grid columns and no lost filter values.
3. On category page, search/filter stays within the selected category; Clear filters preserves category scope.
4. Guest clicking bookmark is sent through login; authenticated student can save/unsave and see Saved Projects.
5. Register account; login/logout; reset password path functions with configured test auth.
6. Student creates partial draft, saves, refreshes, resumes, uploads image and PDF, previews, submits.
7. Admin reviews and approves; project becomes visible on homepage, category page, search and detail.
8. Admin requests changes on a different submission; student reads feedback, creates a new version and resubmits.
9. Published project update stays private until new approval; public shows previous accepted content.
10. Admin unpublishes; public detail and authorized media access disappear, Saved Projects does not reveal former content.
11. Unauthorized student cannot access draft/media by changing URL UUIDs.
12. Mobile tests for header, toolbar, drawer, editor, detail sections; no overflow or inaccessible controls.

### 14.5 Launch quality gates

- [ ] Working real data, not static screenshot clone.
- [ ] Five reference layouts matched as described.
- [ ] All planned route URLs resolve and have appropriate access guard.
- [ ] Authentication, student submissions, and admin approval work end-to-end.
- [ ] Data ownership + approved-only reads checked using automated tests.
- [ ] Schema migrations, indexes, RLS/Storage policies are committed.
- [ ] Bookmark icon works and Saved Projects reads actual DB state.
- [ ] No age/location/guardian collection or flows.
- [ ] All design controls usable on mobile, desktop and keyboard.
- [ ] TypeScript, lint, tests and build pass (or precise blockers documented).
- [ ] README explains setup and privileged admin bootstrap.
- [ ] Site legal/policy text marked for owner/legal review before live launch.

---

## 15. CODEX IMPLEMENTATION MILESTONES

Use this order, stopping to verify after each milestone. Do **not** attempt to implement the entire site in one uncontrolled rewrite.

### Milestone 0 — Repository audit + reference inventory

- Inspect installed repo, framework versions, existing files, and migrations.
- Locate five screenshot files. Create `design-references/` if files provided.
- Identify any pre-existing pages/components/data model to reuse safely.
- Read current Next.js/Supabase official guidance for selected versions.
- Write a brief execution plan and any explicit assumptions.

**Done when:** execution order and changes are clear; no destructive assumption about repo or production DB.

### Milestone 1 — Foundation, schema, Auth and security

- Configure supported Next.js App Router, TS, Tailwind, env sample.
- Write 9-table schema, enum constraints, indexes, category seed, profile creation.
- Enable/prove appropriate RLS and private storage policies.
- Implement student signup/login/logout/password recovery, manual admin bootstrap.
- Unit/integration-test role and ownership boundaries.

**Done when:** migrations run; auth works; new accounts are students; unauthorized DB/media access blocked.

### Milestone 2 — Public screenshot-faithful pages

- Build header and UI token system first.
- Build `ProjectCard`, browse toolbar, sidebar/drawer and public query helpers.
- Implement homepage **hero + toolbar + 4-col grid**.
- Implement Discover list with 4-col closed / 3-col open filter mode.
- Implement Category index and category results with live count.
- Implement ProjectDetail split intro and stacked grey panels.
- Ensure public DB reads show only approved/current revisions.

**Done when:** five reference image structures can be visually compared with working public fixtures.

### Milestone 3 — Student creation and bookmarks

- Student dashboard, Saved Projects, bookmark interactions.
- Four-step form with draft save/resume and field validation.
- Private image/PDF upload and media management.
- Project preview, submission, status, revision workflow.

**Done when:** real signed-in student can save a project, attach media, submit it for review, and see correct status.

### Milestone 4 — Moderation and safety

- Admin queue, review detail and atomic decisions.
- Changes-requested/rejected feedback; category management.
- Report handling, project unpublication and audit trail.
- Test published-revision stability and concurrent admin processing.

**Done when:** admin can publish a student project, it appears in public browse, and can be safely unpublished.

### Milestone 5 — Responsive polish, tests and documentation

- Compare UI screenshots at comparable viewports and fix the largest structural mismatches.
- Test mobile filter drawer, editor, nav and detail readability.
- Complete auth/permissions, signed-file, search, status and bookmark E2E tests.
- Add proper loading/empty/error states, optimized images, public SEO.
- Document scripts, env setup, migration/seed instructions, admin bootstrap and known limitations.

**Done when:** all launch quality gates pass or blockers are explicitly reported with reproduction steps.

---

## 16. FINAL DELIVERY FROM CODEX

At completion, provide:

1. Implemented source code in the existing repository.
2. SQL migrations for nine tables, enums/checks, constraints, indexes, RLS policies and Storage access.
3. Idempotent default categories seed, safe admin-bootstrap instructions, `.env.example` with no real keys.
4. README: prerequisites, install, configure Supabase, apply migrations, seed, start app, set up admin, run tests, deploy safely.
5. Automated tests and exact commands used, including key access-denial cases.
6. A brief screenshot-matching report noting any deviations and why.
7. A remaining-work list (if any), with configuration required from project owner.

### Final engineering priority

**First make the app correct and secure, then make it visually faithful, then polish.** But do not stop with a correct backend and an unrelated default UI: the supplied screenshots are a first-class product requirement.

---

## 17. COPY-PASTE CODEX STARTER PROMPT

```text
Read ZIM_SCIENCE_ARCHIVE_CODEX_SPEC_V2.md fully and treat it as the primary
build specification for Zim Science Projects Archive. Also inspect all five
reference screenshots in design-references/ before building the public UI.

The screenshots define the intended design language: white background,
minimal navigation, large centered homepage hero, grey search/filter controls,
four-column desktop project grid (three when filter sidebar is open), small
understated cards with working bookmarks, centered category headings, and a
project detail page with a split introductory hero and stacked grey sections.

Build the screens missing from the images (auth, student dashboard, editor,
media upload, preview/status, admin review, reports) so they follow the same
visual language. Do not implement location capture, age verification, or
guardian-consent workflows; use standard email/password authentication.

Inspect the current repository before edits, preserve compatible existing
work, and implement the app milestone by milestone. Deliver real Supabase
persistence, approved-only public reads, strong owner/admin authorization,
private media, real search/filters/sort, a revision-based publishing flow,
and working bookmarks.

Begin with Milestone 0 (repository audit) and Milestone 1 (foundation/schema),
then implement Milestone 2 public pages and verify their structure against the
five screenshots before moving on. Run and report tests at each milestone.
Document all configuration, migration, and setup steps in README.
```

---

## 18. DOCUMENTATION FOR THE IMPLEMENTER

Consult current official documentation, not memorized SDK APIs:

- Next.js: https://nextjs.org/docs
- Supabase overview: https://supabase.com/docs
- Supabase changelog: https://supabase.com/changelog
- Supabase server-side Auth: https://supabase.com/docs/guides/auth/server-side
- Supabase PostgreSQL/RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Storage authorization: https://supabase.com/docs/guides/storage/security/access-control
- Private file access: https://supabase.com/docs/guides/storage/serving/downloads
- WCAG accessibility guidance: https://www.w3.org/WAI/standards-guidelines/wcag/

**End of screenshot-aligned Codex specification, Version 2.0.**
