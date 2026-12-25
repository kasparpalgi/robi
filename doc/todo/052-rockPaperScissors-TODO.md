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
