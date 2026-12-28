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

## Results

**Summary** — The avatar walks on tap (A* path-finding on the grid), on arrow keys/WASD (camera-relative, Space jumps) and on a touch joystick + jump button (shown on touch devices, or with `?touch`). A rounded low-poly avatar (6 looks × 8 colours; look 0 / colour 0 until the choice screen in 013) bobs while walking, and a ring marks where a tap sent it. A third-person camera follows with damping, orbits on drag (mouse or one finger on empty space), eases back behind the avatar after 3 s without a drag or steering, and is pulled in so it never clips into terrain. `?fps` shows an fps overlay; `?test` exposes `window.robi` for the e2e tests.
- Sim: `walkTo` now runs `findPath` (A*: 8 directions, diagonals only across open flat ground, one block up or down, objects avoided) and the tick walks the path. An unreachable spot ends the path at the closest reachable cell. New `steer` command (direction 0..1 + jump) carries held keys/stick input into the sim; steering cancels a tap's path. A path that gets blocked mid-walk stops the avatar.
- Performance: the terrain block bevel went from 2 segments (300 triangles a block) to 1 (108); with 2 the island ran at 35 fps on the dev machine's Intel HD 630, with 1 it runs at 60.

**Files changed**
- created: `src/lib/sim/path.ts` (+ `path.test.ts`), `src/lib/render/{avatar,camera,picking}.ts` (+ `picking.test.ts`), `src/lib/input/{keys,pointer,touch,steer}.ts` (+ `steer.test.ts`), `src/lib/ui/{Joystick,Fps}.svelte`, `tests/e2e/movement.e2e.ts`
- modified: `src/lib/sim/{world,rules,tick}.ts` (+ `rules.test.ts`, `tick.test.ts`), `src/lib/render/{scene,terrain,palette}.ts`, `src/routes/+page.svelte`, `playwright.config.ts` (one worker: software WebGL starves parallel tests), `package.json` (0.3.0)

**Verification**
- `npm run check` — 0 errors, 0 warnings.
- `npm test` — 12 files, 79 tests pass (path-finding, steering, jump, picking, steer mapping, bad `steer` input).
- `npm run test:coverage` — sim 99.6 % lines (threshold 90 %).
- `npm run test:e2e` — 7 pass (tap-walk, keys + jump, camera orbit and return, touch joystick, joystick hidden on desktop, `?fps`, island renders clean). Screenshots in `test-results/` (git-ignored): `tap-walking.png`, `touch-joystick.png`, `fps.png`.
- 60 fps — measured by hand in headless Chrome on the real GPU (Intel HD 630, 1280×720, walking): the `?fps` overlay read 60 fps; screenshot `test-results/fps-gpu.png`. The e2e suite runs on SwiftShader (software WebGL, about 1 fps), so it cannot assert a frame rate; the `?fps` test only checks the overlay shows.

**Acceptance criteria**
- [x] Tapping a reachable spot walks the avatar there around obstacles — `tick.test.ts` "walks round a wall…", `path.test.ts` "goes round a wall", e2e "a tap on the ground walks the avatar there". An unreachable spot walks to the nearest reachable one — `path.test.ts` "ends at the closest reachable cell when the spot is walled in" (unit test only; no e2e: the e2e world offers no unreachable but pickable spot, since taps on the sea are ignored).
- [x] Arrow keys/WASD and the touch joystick move the avatar — e2e "arrow keys and WASD…" and "the touch joystick walks…" (screenshot `test-results/touch-joystick.png`, mobile emulation with `hasTouch`; the stick is driven by mouse events because Playwright cannot drag a touch).
- [x] The camera follows smoothly and returns behind the avatar after 3 s without input — e2e "dragging orbits the camera, which swings back…" (damped follow and the return rate are by design, not measured; the return is asserted to complete).
- [x] 60 fps with the full island — `?fps` overlay on the real GPU read 60 fps (see Verification), after the bevel change.

**Deviations**
- Only the default avatar (look 0, colour 0) is shown; the other 5 looks and 7 colours are built but wait for the choice screen (013).
- The terrain bevel was simplified (2 → 1 segments) to reach 60 fps; the rounded edges are now a chamfer.
- Taps on the sea floor (feet below y 2) are ignored, so the avatar is not sent wading out to sea.
