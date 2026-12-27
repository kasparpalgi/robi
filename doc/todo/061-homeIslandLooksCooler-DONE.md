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

## Results

**Summary** — The home island is alive now, and draws as fast as before.

1. **Meadow**: tufts of grass, flowers in four colours that grow in patches, and pebbles. They sway in the wind and are gone where something is built, stands or is played; ↶ brings them back. The ground is lighter here and darker there, no longer a chequerboard.
2. **Lake**: the moving light of the sea, in its own lighter blue.
3. **Avatars**: a striped shirt, trousers, shoes and a backpack in colours that go with each of the eight, and a tail for each look (cat, bunny, bear, a golden spring, a lion's for the crown, a rainbow for the unicorn). The tail wags in a run and flies up in a fall. In a car or a boat of the island, and on the sledge, the tail and the backpack are put away.
4. **Dust and steps**: puffs in the colour of the ground when anybody runs, jumps and lands, dust behind the cars and a wake behind the boats.
5. **Tower, carrots and chest**: a string of flags over the far end, and the animals of the rally cheer round the course, where there is room. They hop when the child brings something home.

Also mended: the blue sea showed through the cracks at the foot of walls and slopes.

**Files changed**

- Created in `src/lib/render/`: `meadow.ts`, `plants.ts`, `steps.ts`, `stands.ts`, `crowd.ts`, `avatarBody.ts`, `blockLooks.ts`, `melt.ts`, and the tests `meadow.test.ts`, `steps.test.ts`, `avatarBody.test.ts`
- Modified: `avatar.ts`, `chunks.ts`, `scene.ts`, `sky.ts`, `sea/water.ts`, `rally/land.ts` (its crowd is now `crowd.ts`), `quest/friends.ts`, the pictures that show an avatar (imports only), `CLAUDE.md`, `doc/plan/03-architecture.md`. Version 0.47.0
- Deleted: none

**Verification**

- `npm run check`: 0 errors. Prettier: clean
- Unit tests with coverage on the Dell: 1539 of 1540. The one that failed (`shared-island.test.ts`, "washes an animal…") ran into its limit of 5 seconds at 5.3 while the machine was busy. Its file alone then passed, 27 of 27
- Browser tests on the graphics card: 113 of 113 (67 on the Mac, 33 on Karel, 13 on the MateBook)
- Pictures a second on Karel, 1280 × 800, `?test&life`:

| | before | after |
| --- | --- | --- |
| day | 55 | 56 |
| evening | 55 | 56 |
| night | 55 | 55 |
| running | 56–57 | 57 |
| tower and carrot race | not measured | 57 |

**Acceptance criteria**

- [x] At least 45 pictures a second on Karel — 55 to 57
- [x] Nothing in `src/lib/sim/` changes — `git diff` there is empty
- [x] Pictures of the day, the evening and the night are looked at, at 1280 × 800 and at 844 × 390 (a phone's screen in Chrome, not a real phone)

**Deviations**

- The plants are one mesh for each of six kinds, not one for all: each kind has its own shape.
- To pay for the new things, the lowest layer of blocks is no longer drawn. It lies under the sea, which cannot be seen through.
- The frame rate was measured before a last small tidying of the crowd's flags (`crowd.ts`), which draws the same.
