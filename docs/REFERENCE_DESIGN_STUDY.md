# Reference design study — Illos and beUI Pro

> **Superseded (30 November 2026).** The owner's `Design Screens/` mockups now govern the visual design. The ink/mint/teal palette, hero illustration and dark theme described below were removed in the Design Screens restyle; see `docs/IMPLEMENTATION_PROGRESS.md`. This study is kept for history only.

**Reviewed:** 1 November 2026. This is a design and interaction study for the Zim Science Projects Archive. The owner has authorized a new visual direction from these references while preserving the archive's product scope, routes, and security rules. The V2 specification remains the behavior contract. The five supplied PNGs remain useful for the archive's information hierarchy and grid behavior, but they are no longer a strict color or styling target.

## Source coverage

The live desktop homepages were inspected visually in Chrome. Their public navigation, catalog structure, and relevant example pages were inspected through the web. The review covers the design patterns that map to archive flows; it does not claim to have executed every one of Illos's 158 illustrations or beUI Pro's 301 catalog previews. beUI Pro's premium component source is access controlled, so implementation here is original code based on observed public behavior, not copied premium source.

| Source | Pages and families studied | Observed pattern |
| --- | --- | --- |
| [Illos home](https://illos.dev/) | Home, [library](https://illos.dev/library), [skills](https://illos.dev/skills), [examples](https://illos.dev/examples), [changelog](https://illos.dev/changelog) | Dark/light token system, high contrast sans typography, single bright accent, compact controls, large whitespace, product UI drawings that explain one action. |
| [Illos Interface library](https://illos.dev/library/interface) | [Search filters](https://illos.dev/library/interface/search-filters), [password reset](https://illos.dev/library/interface/password-reset), [command menu](https://illos.dev/library/interface/command-menu) and the Interface catalog | Flat front-on UI illustrations use the product's own visual language. Motion describes a real sequence, plays briefly, and leaves a meaningful still. Search filters demonstrates a list shrinking after a selection; reset illustrates the actual request and completion flow. |
| [beUI Pro home](https://pro.beui.dev/) | Home, [components index](https://pro.beui.dev/components), [Explore](https://pro.beui.dev/explore), [templates](https://pro.beui.dev/components/templates) | Strong hero typography, a prominent accent action, layered surface contrast, disciplined spacing, dense but readable catalog, and motion reserved for state changes. The commercial homepage's sales content is not archive content. |
| [beUI Step Form](https://pro.beui.dev/components/step-form) | Four visible variants | Numbered progress, one clear step at a time, directional transitions, stable validation, and Back/Continue actions. The archive's Overview, Research, Media, Review steps remain intact. |
| [beUI File Upload](https://pro.beui.dev/components/file-upload) | Dropzone preview and file states | Drag/browse affordance, allowed-file guidance, per-file progress, image preview, failure and retry states. Archive file types, limits, private storage, and ownership rules remain as V2 defines. |
| [beUI Empty States](https://pro.beui.dev/components/empty-states) | Archive drawer, search lens, inbox zero, blank board | One concept per illustration, concise reason and next action. The archive already has a code-native first-project illustration; future empty states should share its stroke, palette, and quiet scale. |
| [beUI Approval Queue](https://pro.beui.dev/components/approval-queue) and [Audit Trail](https://pro.beui.dev/components/audit-trail) | Search, status grouping, review details, decision note, history | Compact list rows and an obvious decision focus. The archive's atomic moderation and audit database flows remain the source of truth. |
| [beUI Search Pages](https://pro.beui.dev/components/search-pages), [Data Table](https://pro.beui.dev/components/data-table), [Auth](https://pro.beui.dev/components/auth), [Settings](https://pro.beui.dev/components/settings-pages), [Animated Modal](https://pro.beui.dev/components/animated-modal) | Relevant public examples and variants | Search and sort should preserve context; rows need readable hierarchy; auth forms need clear errors; overlays need focus control, Escape, and visible state transitions. |

## Design system adopted for this project

- **Identity:** technical but human. Use original abstract archive/interface drawings in supporting surfaces. Real student media remains the visual source for published projects. No sample project, author, statistic, claim, or approval state appears in an illustration.
- **Color:** deep ink `#0b1b20` for the home hero; bright mint `#65e0cd` for the hero action and illustration; white/soft grey reading surfaces; teal `#0d746b` for active UI in light mode. The existing dark mode uses matching deep ink and teal tokens. Keep semantic red/green status colors separate from brand accent.
- **Typography:** clear sans headings and UI, compact eyebrow labels where useful, readable long-form research copy. Avoid decorative display tricks in forms and moderation tools.
- **Surfaces:** restrained 10–12px rounding for controls and cards, light borders, layered greys, subtle hover depth. A photographic card stays compact so the four-column desktop grid and three-column filter state remain usable.
- **Motion:** a small shared easing curve. Use 200–300ms transform/color transitions for hover, focus, toast, form-step entrance, and card feedback. The hero illustration has a slow loop and scanner pass. Pause decorative motion under `prefers-reduced-motion`; preserve a meaningful still frame. Never animate a success until the server confirms it.
- **Interaction:** every motion cue corresponds to a real action or a clearly decorative illustration. Keyboard focus and readable status text carry the same meaning without animation. No hover-only controls.
- **Assets:** use project-native React/SVG/CSS. Third-party premium source, trademarks, marketing screenshots, template copy, and demo data are not imported.

## Route-by-route application map

| Archive routes | Reference pattern | Implementation direction |
| --- | --- | --- |
| `/` | Illos split concept hero; beUI strong CTA and motion | An original abstract archive drawing and dark split hero now introduce the real archive. Keep the immediate toolbar and published-project grid below. |
| `/discover`, `/categories`, `/categories/[slug]` | Illos filter demo; beUI search page | Keep URL-backed search/filter/sort and live counts. Add refined cards/controls and restrained transitions without inventing results. |
| `/projects/[slug]` | beUI readable detail surfaces | Preserve revision-bound content, real media, share/save/report, and section navigation. Motion may aid reading and navigation but must never obscure research text. |
| `/signup`, `/login`, `/forgot-password`, `/reset-password` | beUI auth variants; Illos reset illustration | Apply shared form hierarchy, visible validation and pending states. Keep normal email/password and no added onboarding fields. |
| `/dashboard`, `/dashboard/saved`, `/dashboard/projects/[id]`, `/settings` | Illos Interface; beUI empty/settings/data rows | Use one consistent illustration grammar, concise empty states and actual status rows. Saved cards reflect only still-published projects. |
| `/dashboard/projects/new`, `/dashboard/projects/[id]/edit`, `/dashboard/projects/[id]/preview` | beUI step form and upload | Preserve Overview → Research → Media → Review, persisted draft and immutable-submission rules. Enhance step motion and upload feedback only after validating the existing flow. |
| `/admin/reviews`, `/admin/reviews/[revisionId]`, `/admin/categories`, `/admin/reports`, `/admin/projects` | beUI approval queue, audit trail and tables | Improve density and responsive layouts while keeping real counts, server checks, conflict messaging, required feedback, atomic decisions and audit events. |
| `/about`, `/guidelines`, `/privacy`, `/terms`, errors | Illos editorial spacing; beUI recovery states | Keep concise readable content and honest legal draft notices. Use clear next actions for missing/error states. |

## Acceptance and remaining design work

1. Check the new hero, card states, toolbar, contrast, and animation at 390, 768, 1200, and 1512px in a browser. Compare the retained four/three-column behavior with the five repository PNGs, while evaluating new color and motion against this direction.
2. Audit all auth/editor/upload/admin interaction states with real test sessions. The existing Prompt 28/29 gaps remain open, especially authenticated admin viewports and a fresh keyboard/screen-reader pass.
3. Apply the shared surface/motion language to remaining forms, dashboards, review details, and errors in small steps with typecheck, lint, tests, build, and reduced-motion checks. No route should acquire a success animation before the corresponding server action succeeds.
4. Recheck performance: the original hero SVG should stay small, should never block content, and should not shift layout. If it harms mobile loading, simplify the illustration before adding any more motion.
