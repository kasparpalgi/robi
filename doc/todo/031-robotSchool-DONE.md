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

## Results

**Summary** — A child can now lay a row of 3–5 cards for one robot, and Piilu sometimes gets a letter wrong for the child to put right.

- **🃏 Kaardirida** is among a robot's jobs in the command builder. ▶ runs the cards in order and the card being done lights up. A tap on two cards swaps them.
  When the row is over, or ✋ has stopped it, the cards come back to be changed and tried again.
- **Exactly as they lie.** A card becomes a job only when its turn comes. Harvesting or watering before planting: Tilk goes to the empty bed if there is one, shrugs, says
  "Siin ei kasva veel midagi. Enne tuleb istutada!", goes on, and asks at the end whether to swap the order. Each build has its own ↶.
- **One card "kui … siis …"**: at night, when a bed is dry, when a hen is within 6 blocks of the robot. If it is not so when its turn comes, the card is skipped.
- **Piilu's mistake** is every fourth letter question: a word with a picture and one wrong letter (TORM), the sound of the right one, and three letters to choose from.
- No live AI in any of it.

**Files changed**
- Created: `src/lib/sim/robots/row.ts`, `src/lib/shared/slip.ts`, `src/lib/input/rowTool.ts` (each with a test), `src/lib/ui/{RowCard,RowFace,RowStrip}.svelte`,
  `tests/e2e/row.e2e.ts`, 18 recordings
- Modified: `sim/{world,rules,tick}.ts`, `sim/robots/{orders,jobs,menu,capabilities}.ts`, `render/robots.ts` (the shrug), `game.svelte.ts`, `play.ts`,
  `input/{letterTool,orderTool}.ts`, `shared/{learning,writing}.ts`, `ui/{CommandBuilder,LetterCard,RobotBar}.svelte`, `ui/pictures.ts`, `routes/+page.svelte`,
  `i18n/`, tests, `doc/plan/09-reading.md`, `CLAUDE.md`, version 0.26.0

**Verification** (on `tservo`, Linux)
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test` (with coverage): 68 files, 1078 tests. `row.ts` 98 % of lines, everything measured 99 %.
- [x] `npm run test:e2e` (`E2E_GPU=1`): 76 of 76 passed.
- [ ] Nobody has listened to the 18 new recordings.

**Acceptance criteria**
- [x] A row of three cards runs in order, and changing the order changes what happens: `row.test.ts` "is done in order, and another order ends in another island",
  `row.e2e.ts` "three cards are done in order, and swapping two of them changes what happens".
- [x] A silly row ends with a kind line and never with an error: `row.test.ts` "that is silly ends with a kind line…" and "never fails, whatever cards … gets".
- [x] ✋ stops the row, and the island stays as it is then: `row.e2e.ts` "✋ stops the row, and the island stays as it is".
- [x] The robot never makes its mistakes on a letter the child has not learnt: `slip.test.ts` "is never about a letter the child has not learnt, in any of its letters".
  The other letters of the word may be ones the child is still learning.

**Deviations**
- The task said `Machine: windows`. It was run on Linux, where it was started.
- A build in a row picks its own free spot in front of the child: there is no see-through preview for each card.
- "Aita" is not a card, because it needs a build that is already going on.
- M and N, and P and R, may meet in Piilu's question, as in the example. Other letters that look or sound alike still don't.
- A wrong answer to Piilu's question moves the letter one box back, as in every other question.
- A reload ends a row after the card it is at: the row itself is not saved.
- A single order to water or harvest where nothing is planted now also says "Enne tuleb istutada!".
