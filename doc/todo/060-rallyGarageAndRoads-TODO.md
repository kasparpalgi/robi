> Run with: Opus 5.6 / high
> Machine: karel

# 🏎️ The rally grows: choose a car, and new roads

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# 🏎️ The rally grows: choose a car, and new roads

Follow-up of #59, which built the rally: one road in an autumn forest, against Kopp or a friend.

## Original Requirement

\[NEVER REMOVE\]

From #59 "Final finetune": "What to make better? What could be fixed better? What cool in rally experience could be added or in better/cooler visual side?"

## To do, the most fun for the work first

1. **Garage.** Before the start the child chooses a car: a buggy, a truck with big wheels, a racing car, and its colour. They only look different and drive the same. Kept on the child's profile. Stars from the races can open more.
2. **Two more roads**, with rules from the same few pieces (`TYRES`, `MUD`, `ARROWS`, `HUMP` in `sim/races/rally.ts`): **snow** (ice instead of mud: the car slides) and **night in the desert** (lamps on, cactuses, a rope bridge). The road becomes data, and `render/rally/` draws any of them.
3. **Your own best run** as a see-through car that drives along, when the child likes. No numbers and no clock on the screen (`doc/plan/01-product.md`).
4. **Cones that fly** when a car touches them, and a horn 📯 that makes the animals hop.

## Acceptance criteria

- [ ] A child who only taps still wins ⭐ on every road, and the difficulty test in `race.test.ts` covers each
- [ ] Against a friend both see the car the other one chose
- [ ] The island is exactly as it was afterwards

*GitHub issue #60 — end the commit subject with* `(#60)`*.*

_From Kanban card `175e6182-4b01-49d9-beb2-c9035d8895d3`, moved to the agent list._

_GitHub issue #60 — end the commit subject with `(#60)`._
