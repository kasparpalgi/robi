> Run with: Opus 5.6 / medium
> Machine: dell

# More challenges, and a row of goals to complete

## Original Requirement

Follow-up of #26. From that request:

> … what is the goal that must be achieved in the game or where is the challenge part that must be completed …
> even before challenging with each other shall be with machine and ability to set difficultly.

## Analysis

- Depends on 027 (the first challenge) and on the child having played it. Look at what they liked before choosing.
- Ideas: find the chest before Piilu, harvest more carrots than Tilk before sunset, build a bridge before the boat comes.
- Each one trains another movement (the parent, 22 Dec 2026): steering, jumping, aiming, timing. Each gets easier after losses, as in 027.
- **The difficulty is set at /vanem** (the parent, 22 Dec 2026: "difficulty from /vanem is better"). In 027 the child picks ⭐, ⭐⭐ or ⭐⭐⭐ on
  the 🏆 card, and ⭐⭐ and ⭐⭐⭐ are locked until the stars before are won. Instead the parent chooses it in the parent area, for all challenges
  and also for the tower race, with nothing locked. The child's card then only shows the goal and starts it. It is a setting
  (`shared/settings.ts`), and what each one means stays in `sim/challenge.ts`. Getting easier after losses stays as it is.
- A row of goals: a page with a picture for each challenge and the stars won so far, so the child sees what is left.
- Each challenge works with "sides", so the multiplayer task (#22) can reuse it with two people.

## Acceptance criteria

- [ ] At least two more challenges, each with three difficulties and its own picture and spoken goal.
- [ ] The parent sets the difficulty at /vanem, any of the three at once. The child's card no longer asks for it, and the tower race from 027 follows it too.
- [ ] The 🏆 card shows all challenges and the stars won, and they are saved with the world.
- [ ] Losing one never changes the island.

## Verification

- [ ] Unit tests for each: win, lose, leave in the middle
- [ ] e2e: a difficulty changed at /vanem is the one the next challenge starts with
- [ ] the parent and the child play each one

_GitHub issue #28 — end the commit subject with `(#28)`._
