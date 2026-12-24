> Run with: Sonnet 5.6 / high
> Machine: karel

# Mine and yours: ↶ takes back only your own

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.6 / high

# Mine and yours: ↶ takes back only your own

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #33 (and of #22). The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md`. This slice:

> Multiplayer what challenges?

## Analysis

- **Release it only if the race of 032 was fun for both the parent and the child.** The order is 034 → 035 → 036 → 037 → 038.
- Depends on 034 and 035.
- An undo entry holds the exact values from before (`sim/commands.ts`), so taking back an old one now would also erase what the other one has built in the same cells since.

## Implementation Plan

1. `UndoEntry.by`, and one history for each player. ↶ takes the newest entry of the one who taps it. A robot's build belongs to the one who ordered it.
2. A cell or object is put back only if it is still as that entry left it. What the other one has changed since stays.
3. ✋ stops only the robots that work for the one who taps it, or all of them when nobody else is there.
4. Removing what the other one has built today asks *them*, with a picture and ✔ or ✖ (like `ui/FriendCard.svelte`). No answer in 10 seconds is ✖. A build from an earlier day belongs to nobody.

## Acceptance criteria

- [ ] ↶ of one player never changes what the other one has built, in any order of building (unit test with random orders).
- [ ] ↶ on a robot's build takes back all of it, and only for the one who ordered it (unit test).
- [ ] Removing the other one's block asks them: ✖ leaves it and ✔ takes it (e2e with two pages).

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`

*GitHub issue #36 — end the commit subject with* `(#36)`*.*

_From Kanban card `ab33b90b-b9ac-4cf1-a363-48bb18a98dcc`, moved to the agent list._

_GitHub issue #36 — end the commit subject with `(#36)`._

## Results

**Summary** — each player now has a ↶ of their own, and nobody can undo or quietly remove what the other one built.

- **↶** takes the tapper's newest entry. A robot's build belongs to the player who ordered it (`Job.by`).
- **Marks** (`sim/marks.ts`): every write is numbered, and ↶ puts back a cell or object only if nobody has written there since, also when the new block looks the same.
- **✋** stops only the tapper's robots while somebody else is there, else all of them. Each player's half-done build is kept for "Aita".
- **Asking** (`sim/ask.ts`, `ui/AskCard.svelte`): removing what the other one built the same game day shows them the asker's face, the thing and ✔ / ✖, with the spoken line "Kas võin selle ära võtta?". The asker sees ⏳. No answer in 10 seconds is ✖.
- Version 0.29.0.

**Files changed**

- Created: `src/lib/sim/marks.ts`, `src/lib/sim/ask.ts`, `src/lib/sim/own.test.ts`, `src/lib/ui/AskCard.svelte`, `static/voice/ui.mayI.ogg`
- Modified: `sim/` (commands, world, rules, tick, whole, serialize, robots/orders, help, row, jobs, buildJob), `shared/save.ts`, `shared/orders.ts`, `game.svelte.ts`, `play.ts`, `input/objectTool.ts`, `ui/BuildBar.svelte`, `ui/pictures.ts`, `i18n/et.ts`, `routes/+page.svelte`, the tests, `CLAUDE.md`, `doc/plan/10-together.md`

**Verification** (on `mac`; `mate` was unreachable)

- `npm run check`: 0 errors, 0 warnings.
- `npm test`: 1119 of 1119 passed. `npm run test:coverage`: 99.5 % lines.
- `E2E_GPU=1 npx playwright test`: 77 of 78 passed. The failure is `wish.e2e.ts` "a treehouse with a pool and three slides" (bubble already shows the next line), filed earlier as #39 as failing before this change.

**Acceptance criteria**

- [x] ↶ of one player never changes what the other one has built, in any order of building — `own.test.ts` "never changes what the other one has built, in any order of building" (40 random games of 300 steps, with removals by consent, ↶ and ↷).
- [x] ↶ on a robot's build takes back all of it, and only for the one who ordered it — `own.test.ts` "takes back all of a robot’s build, and only for the one who ordered it".
- [x] Removing the other one's block asks them: ✖ leaves it and ✔ takes it — `together.e2e.ts` "removing the other one’s block asks them" (two pages); screenshots looked at.

**Deviations**

- ↶ skips an entry with nothing of yours left in it and takes the one before, so the button never seems dead.
- ↷ never removes again what ↶ brought back for the other player; that needs a new question.
- Who built what is not saved: after everybody has left the island, nothing is asked.
- "Aita" still offers one half-done build at a time, whoever's it is.
- The plan's "only if the race of 032 was fun" is a person's call; the card was moved to the agent list, so it was built.
