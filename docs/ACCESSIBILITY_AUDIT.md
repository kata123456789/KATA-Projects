# Accessibility audit — Prompt 29

Date: 24 October 2026. Target: WCAG 2.2 AA intentions across public, Auth, student, and admin routes. This is an implementation audit, not a conformance certification.

## Findings and fixes

| Area | Finding | Change |
| --- | --- | --- |
| Landmarks and headings | Many page components rendered `<main>` inside the shell's `<main>`; browse cards started at `h3` directly below page headings. | Page wrappers are `div` elements; the shell owns the sole main landmark. Card titles are `h2`. |
| Auth forms | Server validation had no field association or focus destination; reset expiry offered no inline recovery link. | Auth actions identify the invalid field. Controls use `aria-invalid` and `aria-describedby`; the error summary receives focus and reset expiry links to a fresh request. Pending submission is announced. |
| Cards and bookmarks | Repeated bookmark and Explore names gave little context in a list. | Names include the project title. Cover links and bookmark buttons remain separate sibling targets, each at least 44px. Save result/failure still uses the toast live region with rollback. |
| Search and filters | Homepage result changes had no live announcement. The filter drawer's native Escape could close independently of React state. Clear all remained active when nothing could change. | Homepage announces update/result count and shows card skeletons while pending. Escape cancels the dialog event, then closes through React and restores focus. Clear all disables when no optional setting is active. |
| Uploads and media | Programmatically opened file inputs were hidden visually but still in Tab order. A failed cover looked identical to a missing cover; gallery images had no failure state. | Proxy buttons own keyboard access; hidden inputs have `tabIndex=-1`. Failed uploads are alerts with retry. Card, detail, and gallery image failures show named fallbacks. |
| Moderation | A failed review decision used a polite success role; a stale decision had no specific conflict announcement. Report decisions lacked a success announcement. | Review errors use an alert, 409 states explain the stale decision, feedback has a required hint, and the panel marks pending work. Report decisions announce success and disable duplicate actions. |
| Reports and network | The report dialog did not explicitly restore focus or relate details instructions. Offline state depended on each mutation failing first. | Report dialog restores trigger focus, prevents Escape during submission, and associates its details hint. A restrained global offline status tells users to keep the page open and retry. |
| Contrast and focus | Editor secondary text used `#777`, about 4.48:1 on white. | It now uses `#626262` (6.10:1 on white). Existing global focus-visible outline remains. Checked primary/muted/danger/success/fallback pairs by luminance calculation. |

## State coverage

| State | Surface and current behavior |
| --- | --- |
| Initial loading/skeleton | Home, Discover, Settings, and admin Reviews show named loading states or card skeletons. Detail/category routes prioritize pre-stream 404 status; adding loading boundaries there caused HTTP 200 for absent slugs and was reverted. |
| Empty archive/category/search | Real zero-result copy and publish/clear actions on Home, Discover, category detail; category index has its own empty state. |
| Empty saved list/dashboard/review queue | Saved Projects links to Discover; Dashboard links to project creation; admin Reviews shows its empty queue state. |
| Upload progress/failure/retry | Media step has a named progress element, failure alert, retry, cancel, and refresh of media metadata. Hidden file inputs are outside Tab order. |
| Expired login/reset session | Protected routes redirect to login with a guarded return path; reset route and action show an expired-link message and new-link path. Live expiry timing was not exercised. |
| Permission denied | Server ownership/admin checks and 404 masking remain in place; guest protected routes redirect. No authorization policy was changed here. |
| Server error/retry | Shared error boundary, Discover error, and review queue error offer retry; individual form mutations preserve input and show errors. |
| Submitting pending/review conflict | Auth, editor, report, and admin decisions disable duplicate submission and show pending status. Review 409 announces a stale decision and refreshes. |
| Missing/unpublished project | Public lookup uses published pointer; missing project/category slugs return HTTP 404 in the production route smoke check. Unpublication lifecycle was not rerun in this audit. |
| Failed image/offline/intermittent network | Card/detail/gallery fallbacks distinguish unavailable images; global offline message and editor autosave retry preserve user text. Browser offline event behavior was not exercised. |

## Verification and limits

- `npm run typecheck`, `npm run lint`, `npm test` (105/105), and `npm run build` passed after the main changes; a final rerun is recorded in the progress tracker.
- Production HTTP smoke: one main and one `h1` on the sampled public/auth pages; missing category and project returned 404; guest Dashboard and admin Reviews redirected with 307.
- Main contrast ratios computed against actual CSS colors: muted text 6.10:1 on white and 5.35:1 on grey; danger 6.57:1 on white; success 4.81:1 on its pale background; fallback text 4.68:1 on grey. These are sampled pairs, not a full rendered contrast scan.
- Browser automation and a fresh manual keyboard walkthrough could not run: no Playwright runner is installed, the Chrome and in-app browser bridges were unavailable, and native Chrome capture failed with ScreenCaptureKit `-3811`. Axe is present only as a transitive package without a browser/DOM runner. Prompt 28 previously verified guest/mobile dialog keyboard behavior, but those historical checks do not validate this change set. Authenticated admin, upload, and actual screen-reader announcements still need a browser pass.
- The designated test archive's server-only media key was previously reported invalid; protected media HTTP and upload lifecycle verification remain dependent on refreshing that ignored local key. No production data or infrastructure was touched.
