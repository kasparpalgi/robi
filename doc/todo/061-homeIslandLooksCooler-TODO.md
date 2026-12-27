> Run with: Opus 5.6 / high
> Machine: dell

# 🏝️ The home island, as good-looking as the races

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# 🏝️ The home island, as good-looking as the races

Follow-up of #59, which gave home a living sea and clouds, and nearly doubled its pictures a second (32 → 55 on Karel).

## Original Requirement

\[NEVER REMOVE\]

From #59 "Final finetune": "What to make better? What could be fixed better? What cool in rally experience could be added or in better/cooler visual side?"

## What is still plain, seen in the pictures of #59

1. **The meadow** is a green chequerboard. Tufts of grass, small flowers and pebbles, one instanced mesh for all, gone where something is built.
2. **The lake** is one flat blue. It can have the light of the sea (`render/sea/water.ts`).
3. **The avatars** are one colour from behind, where the child sees them all the time: clothes, a backpack, a tail that moves. The six looks and eight colours stay.
4. **Dust and steps**: small puffs when the avatar runs, jumps and lands, and the dust of the rally (`render/rally/index.ts`) behind the cars on the island (`render/rides.ts`).
5. **The tower, carrot and chest races** stand on the meadow, while the boats and the rally have a world of their own: at least flags, and the animals that cheer (`crowd` in `render/rally/forest.ts`).

## Acceptance criteria

- [ ] At least 45 pictures a second on Karel (Intel HD 530, 1280 × 800) on a `?test&life` page
- [ ] Nothing in `src/lib/sim/` changes
- [ ] Pictures of the day, the evening and the night are looked at, on a computer and on a phone's screen

*GitHub issue #61 — end the commit subject with* `(#61)`*.*

_From Kanban card `66a22e24-a5a9-4b47-913e-ea343ed89769`, moved to the agent list._

_GitHub issue #61 — end the commit subject with `(#61)`._
