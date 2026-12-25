> Run with: Opus 5.6 / high
> Machine: karel

# A friend from another home plays on the same island

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# A friend from another home plays on the same island

Follow-up of #46. **The parent decides first**: this lets whoever has the guest link into the child's island while the child is there.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* they "explore and complete adventures together (up to 4 players)" and "help each other".

The plan for all of it: `doc/plan/12-adventures.md`.

## Today

A guest (`GUEST_LINK`) looks, races and plays "Loe ja leia". They can start 🫐 Moosiseiklus only on their own page, alone, because a guest's commands never reach the shared island (`server/gate.ts`, `server/turns.ts`). The family's own devices already play the adventure together.

## To do

1. A guest page may be `playing`: it gets the turns and the whole world, as one that has joined, but the server takes only these commands from it: `walkTo`, `steer`, `wash`, `wear`, `chooseAvatar`. No blocks, objects, robots, ↶ or ✋. The list is on the server (an allowlist, zod-checked), not only hidden buttons.
2. A guest is never the one who gives the world to others, never the owner or the heir, and never saves. When the last of the family leaves, the guest goes back to looking.
3. The child lets them in: a question with the guest's face, ✔ or ✖, as in `ui/AskCard.svelte`. A switch at `/vanem`, **off** by default.
4. Up to 4 on the island. Check that 💦 sends each to another animal, and that the strip at the top still fits a phone.

## Acceptance criteria

- [ ] A guest washes an animal on the child's island, and both pages have the same hash after the round.
- [ ] A guest's `placeBlock`, `assignTask` and `undo` are refused by the server, also when they are sent by hand.
- [ ] With the switch off, everything is as before.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #47 — end the commit subject with* `(#47)`*.*

_From Kanban card `13b6ff04-7e7d-40b0-afa3-ff765525c601`, moved to the agent list._

_GitHub issue #47 — end the commit subject with `(#47)`._

## Results

**Summary** — A friend with the link for guests can now play on the child's own island.

- **The parent's switch** is at `/vanem` › Kõigile: "Külaline võib saarel kaasa mängida, kui laps ta sisse laseb". It is **off by default** (`settings.guestsPlay`).
- **The guest asks, the child decides.** With the switch on and somebody of the family there, the guest's page has 👋. The child sees the guest's face with ✔ and ✖, and Kopp says it aloud. After ✖ the guest can ask again in a minute.
- **On the island** the guest walks, washes, wears a hat and changes its avatar. The server drops every other command (`DOES` in `server/door.ts`), so also `startQuest`: the child begins the adventure, and the 🫐 picture is not on the guest's 🏆 card.
- **It stays the family's island.** A guest never saves it, gives it to another page or gets it, and is never `p1`. When the last of the family leaves, or the parent turns the switch off, the guest looks at a copy again.
- **Four at most** with guests. More of the family still get in.
- **On a phone** the strip with six animals, the king and the stars fits both ways. The 🏆 card did not on a phone on its side (🎩 and ✖ were below the screen, also before this task): now it can be swiped.

**Files changed**
- Created: `src/lib/server/door.ts` and its test, `src/lib/input/doorTool.ts`, `src/lib/ui/DoorCard.svelte`, four recordings in `static/voice/`.
- Modified: `server/together.ts`, `server/turns.ts`, `shared/together.ts`, `shared/settings.ts`, `shared-island.ts`, `open-island.ts`, `play.ts`, `game.svelte.ts`, `RobotBar.svelte`, `ChallengeCard.svelte`, `+page.svelte`,
  `/api/together`, `/vanem` (the switch and the text at the links), `et.ts`, `kopp.ts`, the tests for them, `CLAUDE.md`, `doc/plan/05`, `06`, `10` and `12`, `scripts/README.md`, version 0.38.0.

**Verification**
- `npm run check`: 0 errors. Unit tests: 1257 passed. Coverage of `src/lib/sim/`: 99.6 % of lines.
- Browser suite: 93 of 93 passed on karel with the graphics card. After it Kopp's line was moved to when the card appears, and the guest's test and 612 unit tests passed again.
- The pictures looked at: `test-results/guest/` (the question, the waiting, playing, and the strip at 740×360 and 360×740).

**Acceptance criteria**
- [x] A guest washes an animal on the child's island, and both pages have the same hash after the round: `shared-island.test.ts` › "washes an animal on the child's island, and both have the same island after the round" (whole round, with the king). In real browsers: `parent.e2e.ts` › "the parent allows it and the child says ✔ …".
- [x] A guest's `placeBlock`, `assignTask` and `undo` are refused by the server, also when they are sent by hand: `door.test.ts` › "walks, washes and wears a hat. Whatever else it sends is refused" (18 commands straight to the hub, 5 get through), and `shared-island.test.ts` › "changes nothing else there, also when it is sent by hand".
- [x] With the switch off, everything is as before: `door.test.ts` › "can not even ask while the parent's switch is off", the browser test sees no 👋 before the parent ticks it, and the earlier guest tests pass unchanged.

**Deviations**
- A page that a guest opens again has to ask again. Only a broken connection of the same page does not.
- `mac` and `mate` were not reachable, so the suites ran on karel.
- While testing, the live game on karel was stopped by mistake at 21:16:45 (a `pkill` pattern that also matched it), and started again 8 seconds later.
