> Run with: Sonnet 5.5 / high

# Object catalogue: 27 interactive objects in 6 picture categories

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in
`doc/plan/` (read `01-product.md` › MVP › Objects and `05-data-models.md` › Catalogue). This slice:

> At least 20 interactive objects. Several customisable objects. … Select objects from illustrated
> categories. … Large interactive objects. Clear visual feedback.

## Analysis

- Depends on: 005.
- Affected files: `src/lib/sim/catalog/*.ts` (data, about 5 files of 5–6 objects each), `src/lib/render/objects.ts`,
  `src/lib/render/thumbnails.ts`, `src/lib/ui/{Catalog,ObjectRing}.svelte`, `src/lib/i18n/et.ts`.
- Objects are made from primitives (`Part[]`), with no model files. That same format is what Vidin uses in M4.

## Implementation Plan

1. `ObjectDef` and `Part` types as in `05-data-models.md`. The 27 objects from `01-product.md`, each with an Estonian
   name, colour slots, sizes and a tap action (`bounce`, `spin`, `launch`, `toggle`, `slideAvatar`, `swingAvatar`,
   `grow`, `drive`, `float`…). The tap actions are small functions in `sim/catalog/actions.ts`, tested.
2. `render/objects.ts` turns parts into a cached mesh per def + size + colours, and plays the tap animations.
3. `render/thumbnails.ts`: render each def once to an offscreen canvas → the picture for its card.
4. 🎠 Asjad: 6 category tabs (icons) → a grid of large cards. Tap a card, then tap the world → `placeObject`.
5. Tap an object in the world → a ring of 6 buttons: move (then tap a spot), rotate 90°, "veel üks" (copy),
   colour (cycle the slots), size S/M/L, remove. Each is one command, so ↶ works.
6. Objects not yet found as treasure (011) are locked. For now, everything is unlocked behind a flag.

## Acceptance criteria

- [ ] All 27 objects can be placed from the picture catalogue, and each does its tap action (e2e: a placement and tap smoke test per category, 6 screenshots).
- [ ] Move, rotate, copy, recolour, resize and remove work on objects and can be undone (unit + e2e).
- [ ] The avatar can use the slide, swing, trampoline and stairs (screenshot or GIF).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e` (screenshots)

_GitHub issue #6 — end the commit subject with `(#6)`._
