> Run with: Opus 5.6 / medium
> Machine: dell

# The playground test taps the sandbox and misses, now and then

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.6 / medium

# The playground test taps the sandbox and misses, now and then

Follow-up of #46, found while checking it.

## Original Requirement

\[NEVER REMOVE\]

From #46 "Plan and build more cool stuff": nothing in the game is broken by this, but a test that fails by chance hides a real fault some day.

## What happens

`tests/e2e/objects.e2e.ts` › "mänguväljak: every object is placed …" fails in about 1 of 8 runs (`E2E_GPU=1`, Karel, Node 26): 1 of 12 with #46, 2 of 12 on the commit before it. Always the same: object `o29`, the sandbox at `[31, 3, 31]`, the avatar at `[33.5, 3, 30.5]`, "tapping o29" is never seen. All six taps go somewhere else.

## To do

1. Repeat it (`--repeat-each=12`), and look at a screenshot of the moment: what is over the sandbox? (`pickObject` at the point that `screenOf` gives.)
2. If it is only the test: choose the point as a child would, where the object can be seen. If a child could not tap it either, mend the picking (`render/picking.ts`).

## Acceptance criteria

- [ ] 24 of 24 repeats pass.

*GitHub issue #53 — end the commit subject with* `(#53)`*.*

_From Kanban card `717027f2-fb73-4394-9141-ec251d4cfe9e`, moved to the agent list._

_GitHub issue #53 — end the commit subject with `(#53)`._
