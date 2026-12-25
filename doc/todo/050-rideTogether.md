> Run with: Opus 5.6 / high

# 🚗 One drives, the other has the water

Follow-up of #46.

## Original Requirement

[NEVER REMOVE]

From #46 "Plan and build more cool stuff": "Like my son plays now with friend. But not the same - rather cooler stuff into existing game."
In *Super Bear Adventure* two friends "ride vehicles together", and one can "drive vehicles and solve little challenges".

The plan for all of it: `doc/plan/12-adventures.md`.

## Today

The car, the boat, the balloon and the rocket are ridden alone (`Player.ride`, `sim/ride.ts`).

## To do

1. A second player taps a car or a boat that somebody is in, and sits beside. The driver steers. Either one can get out.
2. In 🫐 Moosiseiklus the one beside washes from the car (`sim/quest/wash.ts`), which goes faster than on foot.
3. Little challenges for the car: a ramp, a row of cones and a puddle, built by Kopp from the command builder (`sim/robots/menu.ts`).

## Acceptance criteria

- [ ] Two pages see both in the same car while it drives (the same hash).
- [ ] A driver who leaves the game does not take the other along, or leave them stuck.

Every new Estonian string needs `npm run voices`. Nobody is hurt, and nothing is for sale (`doc/plan/06-safety.md`).

_GitHub issue #50 — end the commit subject with `(#50)`._
