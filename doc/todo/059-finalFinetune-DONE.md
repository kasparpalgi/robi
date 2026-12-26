> Run with: Opus 5.6 / high
> Machine: karel

# Final finetune

## Original Requirement

[NEVER REMOVE]

What to make better?

What could be fixed better?

What cool in rally experience could be added or in better/cooler visual side?

_From Kanban card `6eb3d0c3-4d1b-46c8-af0b-d7204098e85b`, moved to the agent list._

_GitHub issue #59 — end the commit subject with `(#59)`._

## Results

**What to make better / what could be fixed better** (looked at in the running game, and measured)

| Found | Now |
| --- | --- |
| The home island had only 32 pictures a second on Karel (Intel HD 530, 1280 × 800), because each of its rounded blocks had 300 triangles | **mended:** 55. The blocks look the same with a third of the triangles. It also helps every race that stands on the meadow |
| Home looked flat beside the speedboat race: one blue plane for a sea, and an empty sky | **better:** the sea lives, and clouds drift |
| The island has had cars since #50, but no race for them | **built:** the rally |
| The meadow, the lake, the avatars from behind, and three races without a world of their own are still plain | follow-up `061` |
| Never tried: the MateBook, a phone and two real computers. Nobody has listened to the newest sounds | follow-up `062`, half of it needs a person |

**What cool in rally: 🏎️ Ralli**, a fifth race on the 🏆 card, against Kopp or a friend. (The card says "rally experience". If "really" was meant, this answers that too.)

- Open buggies on a forest road in autumn: through the gates to the far end and back. ⭐ is one lap, ⭐⭐ two and ⭐⭐⭐ three.
- The middle of the road always leads there, so a small child who only taps, or only holds ↑, wins ⭐. Who steers is faster: round the mud, and over the glowing arrows that push the car. The cars fly off a hump.
- To look at: the camera rides low behind the car and widens during a push. Wheels turn and steer, the car leans, dives and squats. Dust, mud, wheel marks, sparks at each gate. The animals of 🫐 cheer with flags, and jump higher the nearer
  a car is. Golden evening light, lamps on when it is night on the island, and fireworks over the finish.

**Files changed**
- Created: `src/lib/sim/races/rally.ts`, `src/lib/render/rally/` (`index`, `car`, `track`, `forest`, `marks`, `rally.test.ts`), `src/lib/render/vehicle.ts`, `src/lib/render/clouds.ts`, five recordings in `static/voice/`,
  and the follow-ups `060-rallyGarageAndRoads.md`, `061-homeIslandLooksCooler.md`, `062-playOnRealDevices.md`
- Modified: the races (`sim/race.ts`, `races/types.ts`, `races/index.ts`, `challenge.ts`, `tick.ts`), `shared/save.ts`, `shared/together.ts` (places up to 64 blocks and 20 gates, which a friend's rally needs), the renderer (`scene`, `chunks`,
  `boat`, `avatar`, `robots`, `picking`, `racePicture`, `sea/ride`, `sea/parts`), `raceTool.ts`, `sfx.ts`, the 🏆 card and the race's screen, the strings, 🛠️'s prompt, the tests (also `voyage.e2e.ts`, see below), the plan and `CLAUDE.md`. Version 0.45.0
- Deleted: none

**Verification**
- `npm run check`: 0 errors. `npm run test:coverage` on the Mac: 1500 passed, 99.6 % of lines in the simulation
- Difficulty: the same test as for the other races. A slow child wins ⭐, a quick one ⭐⭐, and ⭐⭐⭐ takes all of it
- Against a friend: two islands through the server in code (`together.test.ts`), either one wins
- Browser tests on the graphics card: the whole suite on the Mac 110 of 111, and its second half on Karel 55 of 55 (the Mac was slow, so both ran). The rally is won there by taps where the hand points, and the island is as it was
- The one that failed on the Mac, `voyage.e2e.ts` › "on a phone everything fits…", passed on Karel. It clicked the outermost pixel of the ship while the camera was still turning, and the old version turns in the same way. The test
  now waits until the camera rests, and passes 8 times of 8 on the Mac, where it had failed three times running. The whole suite was not run again after that, as only this test changed
- Pictures looked at: the countdown, the drive, the jump, the push, the end, by day and at night, at 1280 × 800 and 844 × 390, the 🏆 card, home by day and at night, and the second island. The rally has 60 pictures a second on Karel

**Deviations** — The card asked questions and gave no criteria, so the choice of what to build is mine. Not tried: a real phone, the MateBook, or two real computers. Nobody has listened to the five new recordings or the sounds.
