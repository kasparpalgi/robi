> Run with: Opus 5.6 / high

# 🏆 A challenge against a robot: a goal, a winner, and how hard it is

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high Machine: dell

# 🏆 A challenge against a robot: a goal, a winner, and how hard it is

## Original Requirement

Follow-up of #26. From that request:

> Where is the instructions what is the goal that must be achieved in the game or where is the challenge part that must be completed to not have to start all over. There then in the future task multiplayer will be planned but even before challenging with each other shall be with machine and ability to set difficultly.

## Analysis

- Today the game has no goal on purpose: `doc/plan/README.md`, pillar 3, "no game over". This card adds a goal beside the free island. **Only the challenge can be lost and started again. The island and what was built on it never are.**
- First proposal, **"Kes jõuab enne?"** (who is first?): the child and Kopp each build a tower on a marked spot. The first to reach the flag at the top wins. It uses what the child can already do (🧱 and a tap) and what Kopp can already do (a build job).
- **The goal is shown before the start, without reading:** a picture of the finished tower, the two spots, one spoken line from Kopp, then 3-2-1. During the race, two rising bars show who is ahead.
- **Difficulty:** ⭐ / ⭐⭐ / ⭐⭐⭐, chosen by the child on the same card. It sets how fast Kopp builds and how high the tower is. The last choice is saved with the world.
- **Losing:** Kopp says something kind, and one big 🔁 starts the same challenge again. Winning gives a 🏆 and opens the next star.
- After either one, the race towers go away and the blocks that were there before come back.
- The rules go in `src/lib/sim/` as a world event in steps, as in `sim/onboarding.ts`. The rivals are "sides", so that a second child can take Kopp's place in the multiplayer task (#22).

Questions for the parent (a comment on the card is enough; without one, the answers in brackets are used):

1. Is it all right that the child can lose a challenge? (yes, only the challenge, and 🔁 is always there)
2. Is the tower race the right first one? Others: find the chest before Piilu, harvest more carrots than Tilk. (tower)

## Acceptance criteria

- [ ] After the first five minutes there is a 🏆 button. It opens a card with the picture of the goal and three difficulties.
- [ ] A child who can't read knows what to do from the picture and the spoken line.
- [ ] The child can win and can lose. Losing offers 🔁, and nothing on the island changes.
- [ ] ⭐ can be won by a six-year-old, and ⭐⭐⭐ is hard for an adult. The speeds are numbers in one place.
- [ ] Leaving in the middle (✖, a reload, the end of the session) puts the island back as it was.

## Verification

- [ ] Unit tests: win, lose, again, leave in the middle, each difficulty, the island's blocks the same before and after
- [ ] e2e: one race won and one lost
- [ ] the parent and the child play one of each difficulty

*GitHub issue #27 — end the commit subject with* `(#27)`*.*

_From Kanban card `8e6f0d7f-90dc-4806-9c47-34bb5f354545`, moved to the agent list._

_GitHub issue #27 — end the commit subject with `(#27)`._
