> Run with: Opus 5.6 / high
> Machine: dell

# 🏆 A challenge against a robot: a goal, a winner, and how hard it is

## Original Requirement

Follow-up of #26. From that request:

> Where is the instructions what is the goal that must be achieved in the game or where is the challenge part that must
> be completed to not have to start all over. There then in the future task multiplayer will be planned but even before
> challenging with each other shall be with machine and ability to set difficultly.

## Analysis

- Today the game has no goal on purpose: `doc/plan/README.md`, pillar 3, "no game over". This card adds a goal beside the
  free island. **Only the challenge can be lost and started again. The island and what was built on it never are.**
- **What it is for** (the parent, 22 Dec 2026): to keep the game interesting, and to train motor skills: moving, aiming, doing.
  So a challenge is never only clicking on one spot.
- First proposal, **"Kes jõuab enne?"** (who is first?): the child and Kopp each build a tower on a marked spot. The blocks lie
  a short run away, with a step to jump over: run, pick up a block, run back, place it. The first to finish the tower wins.
  The arrow keys, Space, tapping and the touch joystick all work. Kopp runs the same way, so the child sees how it is done.
- **The goal is shown before the start, without reading:** a picture of the finished tower, the two spots, one spoken line
  from Kopp, then 3-2-1. During the race, two rising bars show who is ahead.
- **Difficulty:** ⭐ / ⭐⭐ / ⭐⭐⭐, chosen by the child on the same card. It sets how fast Kopp builds and how high the tower
  is. The last choice is saved with the world.
- **It gets easier by itself:** after 2 losses in a row Kopp gets a little slower, and again after each further loss, until the child
  wins. Nobody says so, and the stars stay as chosen. After a win it goes back up one small step, so that it stays exciting.
- **Losing:** Kopp says something kind, and one big 🔁 starts the same challenge again. Winning gives a 🏆 and opens the
  next star.
- After either one, the race towers go away and the blocks that were there before come back.
- The rules go in `src/lib/sim/` as a world event in steps, as in `sim/onboarding.ts`. The rivals are "sides", so that a
  second child can take Kopp's place in the multiplayer task (#22).

Answered by the parent on 22 Dec 2026: the child may lose, but after losing too many times it must get easier. The first
idea is to keep it interesting and to train motor skills. The tower race with running is the planner's proposal from that.

## Acceptance criteria

- [ ] After the first five minutes there is a 🏆 button. It opens a card with the picture of the goal and three difficulties.
- [ ] A child who can't read knows what to do from the picture and the spoken line.
- [ ] The child can win and can lose. Losing offers 🔁, and nothing on the island changes.
- [ ] Winning takes running, jumping and placing, with the keys, by tapping or with the joystick.
- [ ] After 2 losses in a row the next race is easier, and easier again until the child wins. It never says so.
- [ ] ⭐ can be won by a six-year-old, and ⭐⭐⭐ is hard for an adult. The speeds are numbers in one place.
- [ ] Leaving in the middle (✖, a reload, the end of the session) puts the island back as it was.

## Verification

- [ ] Unit tests: win, lose, again, leave in the middle, each difficulty, easier after losses, the island's blocks the same before and after
- [ ] e2e: one race won and one lost
- [ ] the parent and the child play one of each difficulty

_GitHub issue #27 — end the commit subject with `(#27)`._
