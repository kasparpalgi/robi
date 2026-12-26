> Run with: Opus 5.6 / xhigh
> Machine: karel

# 🏔️ Build on the second island, and something to do there that home does not have

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / xhigh

# 🏔️ Build on the second island, and something to do there that home does not have

Follow-up of #51.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* one can "explore different worlds and discover secret places".

From #51 "A boat trip to a second island with secret places": "Bigger than one session if the island is also to be built on. Then file the rest."

The plan for all of it: `doc/plan/12-adventures.md`.

## Today

⛵ Saladuste saar (`sim/voyage/`) is laid over the shared island and is never saved: it is made from numbers each time (`isle.ts`), and only `world.album` keeps what was found. No blocks or objects can be placed there, and the robots do no work.

## To do

1. First ask: does the child want to build there, or only to visit? Watch a few trips. If only to visit, do 3 and leave out 2.
2. Building there: the second island has to be saved, beside home and never mixed with it (`shared/save.ts`, `sim/serialize.ts`, `sim/whole.ts`, `lib/save-client.ts`). ↶, the marks and the question "may I take this away?" are for one island at a time. The secret places have to stay reachable, whatever is built.
3. Something of its own: ice that one slides on, a sledge down the mountain, or snow to roll into a bigger snowman.

## Acceptance criteria

- [ ] What is built there is there on the next trip, and home is still exactly as it was (the same hash).
- [ ] An older save opens as before.
- [ ] Nobody can shut a secret place, or themselves, in.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #54 — end the commit subject with* `(#54)`*.*

_From Kanban card `2cb0cf6a-00e1-4fa4-aadd-6642e9aa7476`, moved to the agent list._

_GitHub issue #54 — end the commit subject with `(#54)`._

## Results

**Summary** — Already complete in `503f187` (version 0.44.0, 2026-12-26), before this run began. The same request had been queued twice: as a file for the Dell (`archive/054-buildOnSecondIsland-DONE.md`, where the whole outcome is) and as this Kanban card. Nothing was left to build, so this run checked it again on today's `main` (0.44.1, with #55 in it). The live game on karel has it.

1. Build there, or only visit? Kaspar's answer was "Build there" (`doc/plan/12-adventures.md`).
2. Building there: 🎠, 🧱 and ↶ as at home, kept beside home as `isle`.
3. Something of its own: 🛷, the sledge down the mountain.

**Files changed** — only this file (renamed). No code, so no new version.

**Verification** (on karel with Node 26; `mac` and `mate` could not be reached)

- `npm run check`: 0 errors. `npm test`: all 1470 pass. (With karel's default Node 22, 161 of them fail, as it has no `toBase64()`. The live game runs on Node 26.)
- A check of its own, apart from the tests: the real island as saved on 2026-12-25 (only read), 80 voyages with 700 random blocks, holes and ↶ each, round the secret places and the harbour. No fault in any of them.
- Browser, `voyage` and `voyage-together` on the graphics card: 4 of 4 pass. The phone test, which the first run could not repeat on the MateBook, is one of them. The rest of the browser suite was not run, as no code changed.
- Screenshots looked at: the phone, building, the ride.

**Acceptance criteria**

- [x] What is built there is there on the next trip, and home is still exactly as it was (the same hash): `built.test.ts`, "what the child builds there is there the next time" in `voyage.e2e.ts`, and the 80 voyages, also after a reload. What was found there (the owl, stars, the snowman) stays in the album, as meant in #51: without the album and `isle` the hash is the same.
- [x] An older save opens as before: `built.test.ts`, and the real save from before #54. It only gets the empty defaults (`isle`, `album`, `hat`).
- [x] Nobody can shut a secret place, or themselves, in: `ways.test.ts`, and after each of the 80 voyages' building there was a way to and from every secret place, and the child walked to all three.

**Deviations** — None. Still open from the first run: `056-stuckOnOwnTower.md`, in the Backlog.
