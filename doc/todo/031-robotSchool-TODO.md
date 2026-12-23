> Run with: Opus 5.6 / high
> Machine: windows

# Robot school: orders as a row of cards, and a robot that makes mistakes to correct

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# Robot school: orders as a row of cards, and a robot that makes mistakes to correct

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #22. The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/09-reading.md` ("Learning AI agents"). This slice:

> it is little learning and more fun fun fun and learning AI agents, too.

## Analysis

- Steps 1–3 depend on nothing. Step 4 depends on 029: leave it out if 029 isn't done.

## Implementation Plan

1. A row of 3–5 cards for one robot: each card is a job and a thing from `MENU` (`sim/robots/menu.ts`). ▶ runs them in order, and the card being done lights up. It uses the job queue the robots already have, and one ↶ for each build.
2. The robot follows the row exactly, also when it is silly (harvest before planting: it shows the empty bed and shrugs).
3. One card "kui … siis …" with two or three conditions (night, thirsty carrots, a hen near).
4. A robot reads a word wrong once in a while ("See on M!" with an N). The child taps the right letter, and the robot thanks them. Only letters the child has learnt (029). Which robot: Vidin if M4 has come, otherwise Piilu.
5. No live AI anywhere in it.

## Acceptance criteria

- [ ] A row of three cards runs in order, and changing the order changes what happens (unit test and e2e).
- [ ] A silly row ends with a kind line and never with an error (unit test).
- [ ] ✋ stops the row, and the island stays as it is then (e2e).
- [ ] The robot never makes its mistakes on a letter the child has not learnt (unit test).

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`

*GitHub issue #31 — end the commit subject with* `(#31)`*.*

_From Kanban card `2e74e58b-0533-4514-90b4-fd118510b11f`, moved to the agent list._

_GitHub issue #31 — end the commit subject with `(#31)`._
