> Run with: Sonnet 5.5 / high

# Third-person avatar: tap to walk, keys, touch joystick, smooth camera

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in
`doc/plan/` (read `01-product.md` › MVP › Movement and `02-child-experience.md`). This slice:

> Third-person camera. Simple movement controls. … Smooth camera movement. Support mouse and keyboard
> initially, with touch-friendly controls considered from the beginning.

A six-year-old controls tapping far better than keys and mouse together, so **tap to walk** is the main control.

## Analysis

- Depends on: 003.
- Affected files: `src/lib/sim/path.ts` (+ test), `src/lib/input/{pointer,keys,touch}.ts`,
  `src/lib/render/{avatar,camera,picking}.ts`, `src/lib/ui/Joystick.svelte`.

## Implementation Plan

1. `sim/path.ts`: A* on the walkable grid (step up and down 1 block). The `walkTo` command sets a path, and the tick moves along it.
2. Avatar look: a rounded, friendly low-poly character built from primitives, 6 looks × 8 colours (the choice
   screen comes in 013; use a default here). A walk and idle bob animation.
3. `render/picking.ts`: raycast the tap to a block face. Tap the ground → `walkTo` + a small ring marker.
4. Keys: arrows/WASD move relative to the camera, Space jumps. Touch: an on-screen joystick (bottom-left,
   ≥ 120 px) and a jump button, shown only on touch devices.
5. `render/camera.ts`: follows behind and above, with damping. Dragging the mouse or one finger on empty space orbits.
   It eases back behind the avatar after 3 s idle. The camera never clips into terrain (raycast and pull in).

## Acceptance criteria

- [ ] Tapping a reachable spot walks the avatar there around obstacles. An unreachable spot walks to the nearest reachable one (test + e2e).
- [ ] Arrow keys/WASD and the touch joystick move the avatar (e2e with keyboard, and a touch emulation screenshot).
- [ ] The camera follows smoothly and returns behind the avatar after 3 s without input.
- [ ] 60 fps on the dev machine with the full island (the `?fps` overlay, screenshot).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e` (screenshots)

_GitHub issue #4 — end the commit subject with `(#4)`._
