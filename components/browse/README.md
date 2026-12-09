# Browse components

`BrowseLayout` composes the toolbar, wide-screen sidebar, and phone filter dialog. Place `ProjectGrid` in its `children`. At 1200px and wider the closed grid has four columns; opening filters gives the sidebar approximately 280–320px and the grid three columns. Below 1200px the sidebar is a modal drawer, so the grid does not lose width. At 380px and narrower the toolbar gives Filter its own row to keep both selects readable. A development-only visual and interaction preview lives at `/dev/browse` (`next dev` only).

## Component API

| Component | Required data and callback | Behavior |
| --- | --- | --- |
| `BrowseLayout` | `filters: BrowseFilters`, `categories: BrowseCategory[]`, `years: BrowseYear[]`, `onChange(next)`, `children` | Owns only the filter panel's open state. Optional `fixedCategory` preserves a category route on Clear all; optional `loading` disables toolbar changes. Optional `title`, `status` and `defaultSidebarOpen` (category pages open the wide-screen sidebar by default). |
| `BrowseToolbar` | `title`, `status`, filters and `onChange`, plus `filterOpen`, `onToggleFilters` | Renders the page heading and live result count on the left, and the Filters toggle and Sort by select on the right (Design Screens layout). Search lives in the site header; an active query shows a Clear search chip. |
| `SortDropdown` | `value: PublicSort`, `onChange(sort)` | Latest, Oldest, Title A–Z. |
| `FilterToggle` | `open`, `onClick` | Accessible expanded state and optional controlled panel ID. |
| `FilterSidebar` | Filter state, category/year options and `onChange(next)` | Native collapsible sections, checkboxes, Clear all, optional close control. Category counts are rendered only when a real `projectCount` is supplied. |
| `MobileFilterDrawer` | Same facet props, `onChange(next)`, `onClose` | Native modal dialog opens with keyboard focus on Close and restores focus to the trigger on dismissal. Draft selections commit on Apply; Escape/backdrop/close discard them. Clear all updates the draft until Apply. |
| `ProjectGrid` | `projects: PublicProjectCard[]`, `saveFor(project): CardSave` | Renders cards with stable IDs. The first four covers load eagerly for a desktop first row. `loading` renders aspect-preserving skeletons; the parent supplies an actual empty state. |
| `ProjectCard` | `project: PublicProjectCard`, `save: CardSave`, optional `showCategory` | Cover links to the project; below it the title and bookmark button, `By {byline}`, and a clock with relative publication time (plus category on category pages and the similar-projects rail). Guests are sent to login on bookmark. |

`BrowseFilters` is the public query contract from `lib/data/public-input.ts`: `q`, category slugs, years, sort, and page. `editedFilters` resets page to 1 when a control changes. `clearBrowseFilters` resets all controls; with `fixedCategory` it keeps that slug. `useBrowseUrlFilters()` parses the canonical query and navigates to an updated URL (`q`, comma-separated `category` and `year`, `sort`, `page`). A statically rendered page using the hook must put its client consumer under `Suspense`, per the local Next.js guide. Server pages should parse the same URL with `parsePublicProjectFilters` and query `getPublicProjects`; filtering the entire public archive in the browser is outside this component contract.

`saveFor` must be derived from the signed-in viewer and saved IDs loaded in one batch by a server page. For a student, `onToggleSave` must resolve only after the authorized save/delete succeeds; `ProjectCard` handles pending feedback and errors. Guest saves route to `/login?next=<current local path and query>`. These components do not implement the saved-project API or claim database persistence; that belongs to Prompt 16. The public project DTO and media URL must come from the published-approved revision query. The cover uses `/api/media/[id]`, with image optimization disabled so the route controls authorization and delivery.

Home, Discover, and category results use `useProjectShowMore` to request one additional server-filtered page from `GET /api/projects` per click. It appends unique project cards, merges saved IDs for new cards, reports loading/failure, and updates the `page` URL with the Next.js-supported native History API. Browser Back/Forward changes how many already loaded pages are visible; a direct `?page=N` request still starts with the server-rendered Nth page. Filter/sort changes reset to page 1 through `editedFilters` and remount the list.

The preview fixtures and SVG under `app/dev/browse` and `public/dev` exist only to inspect component layout and callback wiring. They are not production project records or counts. The preview route returns 404 outside development.
