> Run with: Opus 5.6 / medium
> Machine: karel

# 🫐 Kull: tag with jam

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / medium

# 🫐 Kull: tag with jam

Follow-up of #46.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* two friends play "Infection mode (tag): infected players chase the others".

The plan for all of it: `doc/plan/12-adventures.md`.

## To do

1. One is "it" and wears the coat of jam (`render/quest/jam.ts`). Who is touched gets it on, and chases too. The last clean one is the next "it".
2. The robots play as well, so that it works for one child. They run a little slower than the child, and get slower after two losses in a row (as `sim/challenge.ts`).
3. Reuse from 🫐 Moosiseiklus: `Player.jam`, the king's ring is not needed, the strip at the top shows who is still clean.
4. A round is over in about two minutes at most. Funny, not frightening: who is caught giggles.

## Acceptance criteria

- [ ] A child alone can play it against the three robots, tapping only.
- [ ] Two pages agree on who is caught (the same hash).

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #49 — end the commit subject with* `(#49)`*.*

_From Kanban card `c1c50d6e-f737-4689-b01c-f440e97dbc0c`, moved to the agent list._

_GitHub issue #49 — end the commit subject with `(#49)`._

## Results

**Summary**

🫐 **Kull**, on the 🏆 card, for one child or for everybody on the island.

1. A garden with hedges is laid over the island, as the football field is. Everybody on the island and all three robots play. Who began it is "it", in a coat of jam. 3-2-1!
2. In jam: a tap on somebody, or the big 🫐 for the nearest, and the avatar runs after them. Clean: a tap on the grass runs there. The strip at the top shows who is still clean.
3. Who is touched gets the coat on, giggles and hops for two seconds, and then chases too.
4. When one is left clean, the round is over and everybody hops. That one has won, and so has the first "it" when it got all the others. With 🔁 the last clean one is "it". After a minute and a half the round ends by itself.
5. The robots run a little slower than the child, by the parent's stars, and get slower after two losses in a row. In jam they are about half as fast, and rather chase each other than a person.

**Files changed**

- Created: `src/lib/sim/laid.ts` (what football and tag share), `src/lib/sim/tag/` (`tag`, `run`, `garden` and a test), `src/lib/render/tag/` (`index`, `picture`), `src/lib/input/tagTool.ts`, `src/lib/ui/TagHud.svelte`,
  `tests/e2e/tag.e2e.ts`, `tests/e2e/tag-together.e2e.ts`, 8 recordings in `static/voice/`
- Modified: `src/lib/sim/` (`aside`, `challenge`, `commands`, `rules`, `serialize`, `tick`, `whole`, `world`, `match/{field,match,places}`), `src/lib/shared/{orders,profile,save}.ts`, `src/lib/server/door.ts`, `src/lib/{game.svelte,play}.ts`,
  `src/lib/input/{letterTool,raceTool,taps}.ts`, `src/lib/render/{avatar,marks,robots,scene,thumbnails}.ts`, `src/lib/i18n/`, `src/lib/ui/{AskCard,ChallengeCard,DoorCard,FriendCard,Hand,TalkButton}.svelte`, `src/routes/+page.svelte`,
  tests, `CLAUDE.md`, `doc/plan/10-together.md`, `doc/plan/12-adventures.md`, `package.json` and `package-lock.json` (0.40.0)

**Verification**

- `npm run check`: 0 errors. Unit tests: 1301 passed, 99.6 % of the lines in `src/lib/sim/`.
- `npm run test:e2e` on Karel with the graphics card (`E2E_GPU=1`, a fresh production build; the mac and the MateBook did not answer): 99 of 99 passed, in 13.3 minutes.
- `npm run voices`: 8 new recordings, 0 failed after a second try.
- Measured in the simulation for a child who only taps: about ten seconds to catch the robots as "it". Running away on ⭐ it won 6 rounds of 6, a slow one on ⭐⭐⭐ 0 of 6, and one who stands still 1 of 6.
- Looked at in pictures (`test-results/tag/`): the card, the start, a catch, the end, running away, and a phone (844 × 390). Changed after that: the hedges are one block high, because two hid the robots.
- Seen and left: on a phone, what Tilk says at the start covers a part of the garden for a few seconds.
- Not tried: the child itself, a real tablet, and two computers in two homes.

**Acceptance criteria**

- [x] A child alone can play it against the three robots, tapping only: `tag.e2e.ts` › "a child alone catches the robots with taps on them, and then runs away" (mouse clicks in the browser), and `tag.test.ts` › "a child who only taps catches the robots…".
- [x] Two pages agree on who is caught (the same hash): `tag.test.ts` › "two pages agree on who is caught…" (`hashWhole` every 20 ticks, also for a page that comes in the middle), `shared-island.test.ts` › "tag: all agree…" (three pages through the
  real server code, one a guest), and `tag-together.e2e.ts` (two browsers).

**Deviations**

- `Player.jam` is not used for who is caught: it is a number of ticks that runs out and makes one slow, and the robots have none. Each one who plays has its own `jam` in `world.tag` instead. The coat itself is the one from `render/quest/jam.ts`.
- Nobody can jump in the garden except for the hop of who is caught, so that nobody is safe on top of a hedge.
- Also changed: 🎩 and ✖ of the 🏆 card stand in a column of their own. One more card had pushed ✖ off a phone's screen again, and more games are planned.
