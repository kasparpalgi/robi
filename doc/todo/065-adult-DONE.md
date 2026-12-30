> Run with: Opus 5.6 / xhigh
> Machine: karel

# Adult

## Original Requirement

[NEVER REMOVE]

Make adult always left keys and kid arrow keys.

Also xbox controller if possible for kid or even both possible?

Also multilayer from multiple machi es. See how 'robi' repo hosted on Karel

_From Kanban card `a33ea72e-1409-4303-bf82-5baf6ed431cc`, moved to the agent list._

_GitHub issue #65 — end the commit subject with `(#65)`._

## Results

**Summary** — Two can now play at one computer. 👥 beside 🏆 brings a second player, and one more press sends them away.

| | Walk | Jump | ✋ (kick, chase, wash, get into a car, tap the nearest thing) |
| --- | --- | --- | --- |
| Grown-up | W A S D | Q | E |
| Child | arrow keys | Space | Enter |
| Xbox controller | left stick or the cross | A | X or B |

- **Keys:** the grown-up always has the left side and the child the arrow keys. While only one plays, nothing has changed (WASD turns the camera).
- **Xbox controllers:** both can have one. The first is the child's, the second the grown-up's, and A on the second one brings the grown-up without 👥. With only one, the child has it
  and the grown-up plays on the keyboard. The right stick turns the camera. A browser sees a controller only after a button on it has been pressed.
- **One picture:** the camera steps back to show both, and neither can walk out of it. If a car or a tap takes the child far away, the grown-up is brought along.
- **Many machines:** this was built before (#32–#47) and runs on Karel. New: the pair also works on an island shared with other computers. Not for guests.
- **Not yet:** the five races. There only the child runs, and the grown-up waits. That is `066`.

The card says "see how the 'robi' repo is hosted", as if it were meant for another repo. No other repo here has a game for two, so it was built in this one.

**Files changed** — created `src/lib/pair.ts`, `src/lib/input/pads.ts`, `src/lib/input/action.ts`, `src/lib/ui/PairHelp.svelte`, `src/lib/pair.test.ts`, `src/lib/input/hands.test.ts`,
`tests/e2e/pair.e2e.ts`, two recordings in `static/voice/`, `doc/todo/066-raceAtOneComputer.md`; modified `input/keys.ts`, `play.ts`, `me.ts`, `asks.ts`, `shared-island.ts`, `server/turns.ts`,
`shared/orders.ts`, `sim/company.ts`, `sim/players.ts`, `sim/rules.ts`, `render/scene.ts`, `render/avatar.ts`, `render/camera.ts`, `game.svelte.ts`, `ui/RobotBar.svelte`, `+page.svelte`, the
strings, `CLAUDE.md`, `doc/plan/10-together.md`, `package.json` (0.50.0).

**Verification**
- `npm run check`: 0 errors. `npm test`: 1560 of 1560 passed.
- The whole browser suite, half on the Mac and half on the MateBook: 116 of 116 passed. After that two things changed (no limit on walking in a race, football or tag, and how the key cards look), and
  `pair`, `movement`, `race`, `football` and `tag` were run again after the first (21 passed), `pair` after the second (2 passed).
- Looked at in screenshots: both in the picture, the key cards on their own sides.
- **Not tested:** a real Xbox controller. The tests use made-up ones with the browser's standard layout.

**Acceptance criteria** — the file has none.
**Deviations** — None.
**Next** — `066-raceAtOneComputer.md` (run this next; needs nothing before it): the races, child against grown-up.
