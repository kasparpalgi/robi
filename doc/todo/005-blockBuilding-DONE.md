> Run with: Sonnet 5.5 / medium

# Block building: place, remove, colours, materials, undo button

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in
`doc/plan/` (read `01-product.md` › MVP › Blocks and `02-child-experience.md`). This slice:

> Place, move, rotate, duplicate and remove objects. Change colours and materials. Build using blocks …
> Tap large visual buttons. … Experiment without worrying about making mistakes.

## Analysis

- Depends on: 003, 004.
- Affected files: `src/lib/ui/{Hud,BuildBar,ColorWheel}.svelte`, `src/lib/render/{chunks,ghost}.ts`,
  `src/lib/i18n/et.ts`, `src/lib/audio/sfx.ts`.

## Implementation Plan

1. `render/chunks.ts`: redraw only the 16 × 16 chunks that changed. One `InstancedMesh` per material, colour per instance.
2. The HUD (≥ 72 px buttons, icons only, labels in `i18n/et.ts`): 🧱 Ehita opens 12 colours + 4 materials
   (wood, stone, glass, candy) + the eraser. ↶ Tagasi. The selected swatch is big and bouncy.
3. A ghost block shows where the next block goes (the face under the pointer). Tap → `placeBlock`. In eraser mode → `removeBlock`.
   There is a reach limit (8 blocks from the avatar). Further taps walk closer first.
4. Feedback: a "plop" puff and a sound on place, a "pop" on remove (CC0 sounds from Kenney, note the source in `static/sfx/README.md`).
5. ↶ undoes the last entry. Holding ↶ undoes one step a second, with a rewind sound.

## Acceptance criteria

- [ ] A child can place and remove blocks in all 12 colours and 4 materials using taps only (e2e + screenshot).
- [ ] ↶ undoes place and remove in order, back to the start of the session (e2e).
- [ ] Placing 500 blocks keeps 60 fps on the dev machine (`?fps`, screenshot).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e` (screenshots)

_GitHub issue #5 — end the commit subject with `(#5)`._

## Results

**Summary** — Block building works with taps. `render/chunks.ts` draws the island in 16 × 16 chunks, one
`InstancedMesh` per look (island, wood, stone, glass, candy, lake) with a colour per instance, and redraws only the
chunks whose blocks changed. 🧱 Ehita opens a bar with 12 colours, 4 materials and the eraser (all ≥ 72 px, icons
only, Estonian labels in `i18n/et.ts`). A ghost block follows the mouse; a tap places or erases (reach 8 blocks,
farther taps walk closer first). Plop puff plus sound on place, pop on remove. ↶ undoes one step; holding it
rewinds one step a second with a rewind sound.

**Files changed** — created: `src/lib/render/{chunks,ghost}.ts` (chunks.ts replaces `terrain.ts`),
`src/lib/input/build.ts` + `build.test.ts`, `src/lib/ui/{Hud,BuildBar}.svelte`, `src/lib/i18n/et.ts`,
`src/lib/audio/sfx.ts`, `tests/e2e/building.e2e.ts`, `tests/e2e/robi.d.ts`. Modified: `palette.ts` (12 colours),
`scene.ts`, `input/pointer.ts` (hover), `game.svelte.ts`, `routes/+page.svelte`, `tests/e2e/movement.e2e.ts`
(shared `Robi` type), `package.json` (0.4.0). Deleted: `render/terrain.ts`.

**Verification**
- `npm run check`: 0 errors, 0 warnings.
- `npm test`: 83 passed. `npm run test:coverage`: 99.6 % lines (threshold 90 %).
- `npm run test:e2e`: building (3), island, movement (5) all pass.

**Acceptance criteria**
- [x] A child can place and remove blocks in all 12 colours and 4 materials using taps only — `building.e2e.ts`
  "a child builds with all 12 colours and 4 materials…" places 48 blocks by tapping every swatch × material, then erases
  one; screenshot `test-results/building-48.png`.
- [x] ↶ undoes place and remove in order back to the session start — same test clicks ↶ 49 times and ends with 0 blocks;
  order is covered by `build.test.ts` "places and erases through the sim, and undo goes back in order".
- [ ] Placing 500 blocks keeps 60 fps — not measurable here: headless SwiftShader renders ~2 fps even on the bare
  island. `building.e2e.ts` "500 blocks do not slow the frame rate down" shows 500 blocks cost < 30 % of the frame rate
  (screenshot `test-results/fps-500.png`). The 60 fps check with `?fps` on the real dev machine is still to do by hand.

**Deviations**
- Sounds are synthesised with the Web Audio API (`audio/sfx.ts`) instead of Kenney CC0 files, so there is nothing to
  download or credit (no `static/sfx/README.md`).
- No separate `ColorWheel.svelte`: the 12 colours are swatches in `BuildBar.svelte`.
- The eraser sits in the build bar (not a HUD button); the bottom layer of blocks cannot be erased.
