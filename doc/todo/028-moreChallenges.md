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
- A row of goals: a page with a picture for each challenge and the stars won so far, so the child sees what is left.
- Each challenge works with "sides", so the multiplayer task (#22) can reuse it with two people.

## Acceptance criteria

- [ ] At least two more challenges, each with three difficulties and its own picture and spoken goal.
- [ ] The 🏆 card shows all challenges and the stars won, and they are saved with the world.
- [ ] Losing one never changes the island.

## Verification

- [ ] Unit tests for each: win, lose, leave in the middle
- [ ] the parent and the child play each one

_GitHub issue #28 — end the commit subject with `(#28)`._
