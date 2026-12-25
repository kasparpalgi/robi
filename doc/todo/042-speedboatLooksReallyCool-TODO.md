> Run with: Opus 5.6 / high
> Machine: karel

# The speedboat race with Jassu, made to look really cool for kids

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high Machine: karel

# The speedboat race with Jassu, made to look really cool for kids

## Original Requirement

\[NEVER REMOVE\]

From #40: "Speedboat with obstacles including Rotweiler called Jassu that is hardest obstacle (our dog). Between 2 islands on multilayer or think plan and create followup to make it visually really cool for kids"

## What there is after #40

The race works against Piilu and against a friend (`sim/races/boat.ts`, `render/boat.ts`): boats, crates, rocks, a log, Jassu. But it lies over the meadow like the other races, so it looks like a pool in the grass, seen from a camera that stands still.

## Plan, the most fun for the work first

1. **A real sea with two islands.** While the race lasts, draw open sea round the course, and make each shore an islet of its own with a palm tree, a pier and a lighthouse. Only drawing: the course (`sim/course.ts`) and `before` stay as they are.
2. **A camera that rides along.** Low behind the boat and a little wider at full speed. The child must still see the next obstacle and be able to tap it, so try it with taps only before keeping it. The still camera stays for the end.
3. **Water that answers.** A V-shaped wake that grows with speed, spray at the bow, a splash ring when the boat is bumped, slow waves.
4. **Boats that lean.** They lean into a turn, lift the bow when they start and rock when they stop.
5. **Jassu as himself.** Paddling paws, ears that flap, a shake that throws drops after he has caught a boat, and a ball in his mouth when he swims off happy. He is a friend who wants to play, never frightening. A photo of the real dog would help to get his markings right.
6. **The end.** Fireworks over the winner's island, and Jassu on the pier beside the winner.
7. **Sounds.** A motor that rises with speed, and a real bark in place of the made-up one (`audio/sfx.ts`), with a licence that allows it.

## Acceptance criteria

- [ ] In the race no grass is seen round the course, and there are two islands in a sea
- [ ] A child who only taps still wins ⭐ (`race.e2e.ts`), and the island is exactly as it was afterwards
- [ ] The numbers in `sim/challenge.ts` and the rules in `sim/races/boat.ts` have not changed
- [ ] The race runs as smoothly as the others on the MateBook (`ui/Fps.svelte`)
- [ ] Screenshots of the start, a bump and the end are looked at, on a computer and on a phone's screen

*GitHub issue #42 — end the commit subject with* `(#42)`*.*

_From Kanban card `68374dc1-08e9-40ba-a4f8-364702e7b643`, moved to the agent list._

_GitHub issue #42 — end the commit subject with `(#42)`._
