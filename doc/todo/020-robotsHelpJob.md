> Run with: Sonnet 5.5 / medium

# "Aita": a robot helps the child, or another robot, when asked

## Original Requirement

Follow-up of #12. The plan (`doc/plan/02-child-experience.md` › The visual command builder) gives Kopp the jobs "ehita, too, **aita**,
tule siia". The capability `help` still answers `notYet` (`src/lib/sim/robots/capabilities.ts`), so the builder does not offer it.

## Analysis

- The words, sentences ("Kopp tuleb appi.") and icon are ready: `et.jobs.help`, `et.sentences.*.help`, `JOB_ICONS.help`.
- To decide first: what a child sees when a robot "helps". For example: finish a build that ✋ left half done, or lend a hand to a
  robot that is working.

**Proposal (22 Dec 2026, #23).** Moving this card to the agent list accepts it; write a comment on the card to change it.

- "Aita" finishes a build that ✋ stopped halfway. The robot walks there and puts in the missing blocks, one by one, as in any build.
- It is on offer only when there is such a build. With several, the robot takes the newest.
- Kopp, Tilk and Piilu can all do it. If another robot is still building, the helper joins that build instead.
- One ↶ still removes the whole build. Today `stopRobots()` (`sim/robots/orders.ts`) forgets the jobs, so the
  unfinished one has to be remembered in the save.
- Needs no voice, no AI and no recordings, so it can run at any time.

## Acceptance criteria

- [ ] ✋ in the middle of a tower, then "Aita" ✔: the tower is finished, also after a reload in between, and one ↶ removes it.

- [ ] "Aita" is on offer for each robot that can help right now, and something visible happens on ✔ (sim test + e2e).

_GitHub issue #20 — end the commit subject with `(#20)`._
