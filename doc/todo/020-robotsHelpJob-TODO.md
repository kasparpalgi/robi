> Run with: Opus 5.6 / medium
> Machine: dell

# "Aita": a robot helps the child, or another robot, when asked

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.5 / medium

# "Aita": a robot helps the child, or another robot, when asked

## Original Requirement

Follow-up of #12. The plan (`doc/plan/02-child-experience.md` › The visual command builder) gives Kopp the jobs "ehita, too, **aita**, tule siia". The capability `help` still answers `notYet` (`src/lib/sim/robots/capabilities.ts`), so the builder does not offer it.

## Analysis

- The words, sentences ("Kopp tuleb appi.") and icon are ready: `et.jobs.help`, `et.sentences.*.help`, `JOB_ICONS.help`.
- To decide first: what a child sees when a robot "helps". For example: finish a build that ✋ left half done, or lend a hand to a robot that is working.

## Acceptance criteria

- [ ] "Aita" is on offer for each robot that can help right now, and something visible happens on ✔ (sim test + e2e).

*GitHub issue #20 — end the commit subject with* `(#20)`*.*

_From Kanban card `e15129e8-5b98-4e7f-bac1-1852cdb69312`, moved to the agent list._

_GitHub issue #20 — end the commit subject with `(#20)`._
