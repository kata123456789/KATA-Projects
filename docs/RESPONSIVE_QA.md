# Responsive pass — Prompt 28

24 October 2026. The five PNGs in `design-references/` were inspected directly. `Main page.png` and `Main page scrolled.png` anchor the hero, toolbar and four-column cards; `Category page.png` anchors the centered heading and results grid; `Filter.png` anchors the pale 280–320px sidebar and three result columns; `Project detail page.png` anchors the split hero and broad document panels. The implementation uses live approved revision data, so titles, counts and photos differ from the samples.

## Before and after

| Area | Before this pass | After this pass |
| --- | --- | --- |
| Narrow browse toolbar | Three compact controls were forced onto a row with 12px select text; the 380px exception assigned different grid rows and could leave an awkward gap. | Search occupies its own row. At 481–639px the controls share a readable row; at 480px and below Filter and Category share a row, with Sort full width beneath. Select text is 14px and controls are at least 48px high. |
| Mid-size card grid | A 600px viewport still showed one wide card per row. | Two cards appear from 560px when each has about 250px or more; narrow mobile stays one column. Desktop remains four columns at 1200px and above, or three beside the open sidebar. |
| Project detail | The split hero remained two columns through 768–900px, constraining the title and summary. | The hero stacks below 900px; text precedes a cover with fixed aspect ratio and cover cropping. Research rows keep the document icon beside text. |
| Student and admin controls | Four editor steps became very narrow on phones; media actions and several neutral links had targets under 44px. | Editor steps form a 2×2 set below 481px. Media actions, auth links, card actions, filter rows, dashboard actions and moderation links meet a 44px minimum target. Small admin forms, attachment rows and navigation wrap rather than requiring horizontal scrolling. |
| Dialog focus | The mobile menu used a custom dialog container. Reverse Tab could leave it. | The menu uses a native modal with explicit Tab wrap and focus restoration. The filter drawer, confirmations, report and unpublish dialogs use the same focus boundary. Escape and trigger restoration were exercised in a browser. |
| Private preview | Repeated validation messages used their text as React keys, producing a console warning and a development overlay. | Checklist messages use their field identifiers as keys. The signed-in 375px preview reloaded without console warnings. |

## Browser evidence

- Playwright with local Chrome checked 78 guest route/viewport combinations at 1440, 1280, 1100, 900, 768, 600, 480, 375 and 320px. All measured `documentElement.scrollWidth - clientWidth` as zero. The set covered all public and auth routes plus development layouts for browse, editor, dashboard and project detail. A later targeted 600px check confirmed two 272px card columns with zero overflow.
- Populated desktop screenshots were compared with all five references at 1440px, including a scrolled homepage, category results, an open filter sidebar and project detail. At 1280px the closed grid had four columns; at 1440px an open 302px sidebar left three columns. At 1100px the closed grid had three columns and filters use a modal drawer. At 900px/768px project detail was one column; at 768px the browse grid had two columns; at 375px it had one.
- Mobile interaction assertions passed for menu open, reverse-Tab containment, Escape dismissal and focus restoration; the same four checks passed for filters. Applying Engineering updated the URL and live result count to three. The mobile editor moved from Media to Research and back without overflow. Desktop filters opened as a sidebar with three result columns, restored focus when closed, and returned to four columns.
- A disposable student account on the owner-designated test archive was used for read-only navigation. Dashboard, Saved, New Project and Settings were checked at 375, 768 and 1280px. An existing private draft's status, editor, Media step and preview were checked at those widths. All 24 signed-in page/viewport measurements had zero horizontal overflow. No project fields, media, review or publication state were changed.
- The shared admin navigation CSS was smoke-checked at 375px with the four actual labels: it formed two rows and caused no page overflow. This was a style probe, not an authenticated admin page capture.
- Screenshots were captured as temporary files under `/tmp/zim-*` for inspection. They are QA artifacts, not UI assets or seeded production content.

## Limits

The five admin routes remain protected and no disposable admin session was available for an authenticated browser capture. Their shared queue/card/form CSS was adjusted at narrow widths, and the build and existing component tests cover the route tree, but the live admin queue's responsive appearance and interactions remain unverified. Password reset email delivery, media upload, submission and moderation transitions were outside this read-only responsive pass. Privacy and Terms remain review-required drafts.
