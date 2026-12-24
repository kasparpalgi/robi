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
