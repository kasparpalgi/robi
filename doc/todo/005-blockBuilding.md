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
