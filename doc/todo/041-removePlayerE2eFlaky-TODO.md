> Run with: Opus 5.6 / high
> Machine: karel

# One e2e test fails now and then: removing a child in the parent area

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.6 / medium

# One e2e test fails now and then: removing a child in the parent area

## Original Requirement

Found while running #39. `parent.e2e.ts` › "when the time of one child is up, the other one plays on" failed once in a full run on a Mac (`E2E_GPU=1`, 3 workers): after "Eemalda mängija", the button "Jah, eemalda" never appeared and the test ran into its 300 s. The file alone then passed (14 of 14), with and without the changes of #39. `--repeat-each` does not work on this file: its tests share one PIN.

*GitHub issue #41 — end the commit subject with* `(#41)`*.*

_From Kanban card `2da078c6-bd49-4caa-8255-fb08b765e2b6`, moved to the agent list._

_GitHub issue #41 — end the commit subject with `(#41)`._
