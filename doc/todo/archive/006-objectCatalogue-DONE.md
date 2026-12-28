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

## Results

**Summary** — The 27 objects are in the game. They are data in `src/lib/sim/catalog/` (one file per picture
category, each object a list of primitive parts with colour slots, sizes, collision boxes and a tap action).
🎠 opens a panel with 6 picture tabs and large cards (each card is a picture the renderer draws once). A tap on a card,
then a tap on the ground, places the object (a see-through copy follows the mouse, red where it does not fit). A tap on
any object does its action and opens a ring of 6 buttons round it: move, turn, "veel üks", colour, size, remove.
Every button is one sim command, so ↶ undoes it.
- Tap actions in the sim (`catalog/actions.ts`, tested): `toggle` (door, gate, lamp, window, flower, coop, sandbox),
  `grow` (carrot bed: soil → planted → watered → ready), and the avatar's rides: the slide, the swing, the trampoline
  and the bed (a nap turns the clock to 08:00). Rides need the avatar within 4 blocks; from further away it walks over
  first and then rides. The rest play an animation (`render/anim.ts`, tested) with little balls flying out where it fits
  (apple, bird, splash, confetti).
- Objects now have real collision (`collide.ts`): solid boxes turned with the object, a door and a gate that let the
  avatar through when open, stairs and a trampoline the avatar climbs, and path-finding that stands on them.

**Files changed** — created: `src/lib/sim/catalog/{types,build,nature,farm,playground,vehicles,house,fun,actions}.ts` +
`actions.test.ts`, `catalog.test.ts`; `src/lib/sim/ride.ts`; `src/lib/render/{parts,bursts,anim,thumbnails}.ts` +
`anim.test.ts`; `src/lib/input/{objects,objectTool}.ts` + `objects.test.ts`; `src/lib/ui/{Catalog,ObjectRing}.svelte`;
`tests/e2e/objects.e2e.ts`. Modified: `catalog/index.ts`, `collide.ts` (+test), `path.ts`, `rules.ts`, `tick.ts`,
`world.ts`, `render/{objects,picking,scene}.ts`, `game.svelte.ts`, `i18n/et.ts`, `audio/sfx.ts`, `ui/Hud.svelte`,
`routes/+page.svelte`, `tests/e2e/robi.d.ts`, `doc/plan/05-data-models.md` (the catalogue as built), `package.json` (0.5.0).

**Verification**
- `npm run check`: 0 errors, 0 warnings.
- `npm test`: 191 passed. `npm run test:coverage`: 99.7 % lines in `src/lib/sim/` (threshold 90 %).
- `npm run test:e2e`: 18 passed (the 10 earlier ones, 6 category tests, the ring test, the rides test).
- `npx prettier --check`: clean.

**Acceptance criteria**
- [x] All 27 objects can be placed from the picture catalogue, and each does its tap action — `objects.e2e.ts`
  "every object is placed from the catalogue and does its tap action" × 6 (one per category: click 🎠, the tab and the
  card, tap the ground until it is placed, then tap each object on the screen and check what it did: doors, lamps,
  windows, flowers, gates, coops and sandboxes switch on, the carrot bed grows a stage, the bed makes it 08:00).
  Screenshots `test-results/objects-{loodus,talu,mänguväljak,sõidukid,maja,lõbus}.png`.
- [x] Move, rotate, copy, recolour, resize and remove work and can be undone — unit: `input/objects.test.ts` (each command
  and its undo); e2e: "move, turn, copy, recolour, resize and remove an object, and undo each" (screenshot `objects-ring.png`).
- [x] The avatar can use the slide, swing, trampoline and stairs — e2e "the avatar rides the slide, the swing and the
  trampoline, and climbs the stairs": `test-results/ride-{slide,swing,trampoline,stairs}.png`; unit tests in
  `actions.test.ts` (rides, and stairs climbed by keys and by tap in all four turns).

**Deviations**
- No "unlocked" flag: everything is unlocked. Locking by treasure comes with 011, which adds the list of found ids.
- Cars, boats and the train wagon play a short drive/sail animation on a tap; "drive with tap-to-move" is not built.
- A window lights up when tapped, not by itself at night: there is no night yet (011 adds it).
- Beyond the plan: a `pyramid` part shape, `boxes`/`shut`/`seat`/`exit` on `ObjectDef`, a `when`/`glow` on parts, an
  `endRide` so tapping to walk or steering mid-slide gets off at the end, and tap-to-walk over stairs and other tops.
- Thumbnails are drawn by a second, offscreen WebGL context once at start (about 27 small renders).
- The e2e tap helper falls back to `robi.tapObject(id)` (the same code, without the pixel pick) when a ride has swung the
  camera so that the next object is off screen.
