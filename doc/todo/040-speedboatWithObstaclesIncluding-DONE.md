> Run with: Opus 5.6 / medium
> Machine: karel

# Speedboat with obstacles including Rotweiler called Jassu that is hardest obstacle (our dog)

## Original Requirement

[NEVER REMOVE]

Between 2 islands on multilayer or think plan and create followup to make it visually really cool for kids

_From Kanban card `7bad3a69-ff23-4077-9de2-0aed4ec08abe`, moved to the agent list._

_GitHub issue #40 — end the commit subject with `(#40)`._

## Results

**Summary** — A fourth 🏆 race, "Kiirpaat". Each runner sits in a speedboat in a lane of sea, fetches crates from the island at the far
end and brings them home. In the way are rocks to steer round, a log that drifts from side to side (a short bump), and Jassu the
Rottweiler, the hardest: he swims after the boat in one lane, and when he catches it, it spins for 1.4 seconds and he goes to play with the
other one. It is played against Piilu (⭐ to ⭐⭐⭐), or against a friend on another computer. New recorded lines, a bark and a splash, a
picture on the race card, and the card fits four races and ✖ in one row on a computer and a phone. The bigger visuals (open sea and real
islands, a camera that rides along, wake and spray, fireworks) are planned in the follow-up `042-speedboatLooksReallyCool.md`.

**Files changed**
- Created: `src/lib/sim/races/boat.ts`, `src/lib/render/boat.ts`, 5 recordings in `static/voice/`, `doc/todo/042-speedboatLooksReallyCool.md`
- Modified: the race rules (`sim/race.ts`, `challenge.ts`, `tick.ts`, `world.ts`, `races/*`), `shared/save.ts`, drawing (`render/avatar.ts`,
  `robots.ts`, `race.ts`, `racePicture.ts`, `scene.ts`), `input/raceTool.ts`, `audio/sfx.ts`, `i18n/et.ts`, `i18n/lines/piilu.ts`,
  `ui/ChallengeCard.svelte`, tests, `CLAUDE.md`, `doc/plan/01`, `05` and `10`, version 0.33.0
- Deleted: none

**Verification** (on the Mac)
- `npm run check`: 0 errors
- `npm run test:coverage`: 1168 passed, `sim/` 99.6 % of lines, `races/boat.ts` 100 %
- `npm run test:e2e` with the graphics card: 84 passed. After it one line of drawing changed (a boat no longer spins on after the end);
  then the check, the tests in `tests/` and `race.e2e.ts` (7) passed again
- Looked at screenshots of the race, the win and the card, on a computer and at a phone's size
- The race against a friend is tested through the server's code with two simulated games, not in two browsers

**Deviations** — "Multilayer" was read as "multiplayer". The course lies on the meadow like the other races, so for now the sea looks like a
pool with a sandy shore at each end: the open sea is the first point of the follow-up. Jassu's look is a general Rottweiler, not from a photo.
