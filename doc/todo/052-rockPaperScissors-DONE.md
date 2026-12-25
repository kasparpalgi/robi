> Run with: Opus 5.6 / medium
> Machine: dell

# ✊ Kivi, paber, käärid

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / medium

# ✊ Kivi, paber, käärid

Follow-up of #46.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game." In *Super Bear Adventure* two friends play "Rock, Paper, Scissors".

The plan for all of it: `doc/plan/12-adventures.md`.

## To do

1. On the 🏆 card, against a friend (also a guest) or a robot. Three big buttons: ✊ ✋ ✌️. Best of five, then again or back.
2. Both choose without seeing the other. The server judges, as in "Loe ja leia" (`server/find.ts`), and never tells one page what the other has chosen before both have.
3. The avatars show it with big hands, on the count of three. A tie is the funniest: both fall over.
4. A robot chooses by chance (`createRng`), and says so.

## Acceptance criteria

- [ ] The page of one never gets the other's choice before its own is in (a test on what the server sends).
- [ ] It works against a robot without a network.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

*GitHub issue #52 — end the commit subject with* `(#52)`*.*

_From Kanban card `09527c92-d079-4416-aa94-979cfffc38d7`, moved to the agent list._

_GitHub issue #52 — end the commit subject with `(#52)`._

## Results

**Summary** — ✊✋✌️ Kivi, paber, käärid is on the 🏆 card, against Piilu or a friend on another computer (also a guest).

- Three big buttons. On "Kivi, paber, käärid!" both shake their fists, and on the third word they show big hands. Who wins the throw hops. After a tie both fall over, and it does not count. Three wins end it, then 🔁 or ✖.
- The server judges (`shared/hands.ts`). A page hears nothing of the other's choice, not even that there is one, before both are in.
- Against Piilu the page itself judges, so it needs no network. He chooses with `createRng` and says: "Mina ei piilu! Ma valin alati huupi."
- It is a card over the island, which goes on behind it. When somebody begins football, tag or the boat trip for everybody, it ends.
- The 🏆 card now uses two rows of pictures where that makes them bigger, because nine or ten in one row had become tiny.

**Files changed**

- Created: `src/lib/shared/hands.ts`, `src/lib/input/handsTool.ts` (and a test for each), `src/lib/ui/HandsHud.svelte`, `tests/e2e/hands.e2e.ts`, `tests/e2e/hands-together.e2e.ts`, 11 recordings in `static/voice/`.
- Modified: `server/together.ts`, `shared/together.ts`, `game.svelte.ts`, `play.ts`, `input/raceTool.ts`, `ui/ChallengeCard`, `FriendCard`, `DoorCard`, `TalkButton`, `routes/+page.svelte`, the Estonian lines, `tests/e2e/robi.d.ts`, `CLAUDE.md`, `doc/plan/10` and `12`, the version (0.43.0).

**Verification**

- [x] The page of one never gets the other's choice before its own is in: `handsTool.test.ts`, on what the real hub sends to each page, and `hands-together.e2e.ts` with a guest.
- [x] It works against a robot without a network: `hands.e2e.ts` plays with the browser offline.
- `npm run check`: no errors. `npm run test:coverage`: all 1416 tests pass.
- `npm run test:e2e` on the MateBook with its graphics card: all 108 pass. After the last layout changes, the 29 tests of the 🏆 card and its games passed again there.
- On the Dell (software rendering) `hands-together.e2e.ts` timed out once at the avatar picker, before the game begins.

**Deviations** — The avatars and their hands are pictures on the card and not figures on the island: two who play may be on different islands.
