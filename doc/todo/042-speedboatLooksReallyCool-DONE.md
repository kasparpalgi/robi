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

## Results

**Summary** — The speedboat race now lies in an open sea between two islands, each with palm trees, a pier and a lighthouse whose light
turns. The camera shows the whole course during 3-2-1, comes down behind the child's boat and rides along, a little further back at full
speed, and turns to look home when the boat has a crate. The boats lean, lift the bow and rock, and leave a V of foam and spray. A bump
throws up rings and drops. Jassu paddles, his ears flap, he shakes himself after he has caught a boat, and swims off with a yellow ball.
At the end the camera stands still before the home island: sunset, fireworks in the winner's colours, and Jassu sits on the pier beside
the boats. The motor hums higher with speed, and the bark is a recording of a real dog (CC0, `static/sounds/README.md`).
All of it is only drawing and sound: nothing in `src/lib/sim/` has changed. A tap anywhere, also on an island or the sky, goes to water in
the child's lane.

**Files changed**
- Created: `src/lib/render/sea/` (`index`, `water`, `shore`, `islets`, `jassu`, `wake`, `drops`, `ride`, `parts`, and `sea.test.ts`),
  `static/sounds/bark.ogg`, `static/sounds/README.md`
- Modified: `render/` (`boat`, `scene`, `chunks`, `objects`, `picking`, `camera`, `avatar`, `robots`, `racePicture`), `audio/sfx.ts`,
  `input/raceTool.ts`, `game.svelte.ts`, `ui/RaceHud.svelte`, `CLAUDE.md`, `doc/plan/01-product.md`, `tests/e2e/find.e2e.ts`, version 0.34.0
- Deleted: none

**Verification**
- `npm run check`: 0 errors
- `npm run test:coverage` on the Mac: 1172 passed, 99.5 % of lines, `races/boat.ts` 100 %. (On karel Node 22 has no `toBase64`, so 116
  tests fail there whatever the change.)
- Browser tests with the graphics card, in parts on two machines: every test has passed. `race.e2e.ts` 7 of 7 on karel, the rest on the Mac.
  Failures on the way: `parent.e2e.ts:147`, because my filter had left out the test before it (it passed with the whole file), and three on
  karel that passed on the Mac: `together.e2e.ts:191` (Node 22), `parent.e2e.ts:347` (port 4174 was taken) and `find.e2e.ts:63`, where
  the letters "PUU" stood by chance in the data of a picture. That test now leaves the pictures out, and passes on karel.

**Acceptance criteria**
- [x] In the race no grass is seen round the course, and there are two islands in a sea — `sea.test.ts` ("draws nothing of the island"), and
  screenshots
- [x] A child who only taps still wins ⭐, and the island is exactly as it was afterwards — `race.e2e.ts` › boat
- [x] The numbers in `sim/challenge.ts` and the rules in `sim/races/boat.ts` have not changed — no difference in `src/lib/sim/`
- [ ] The race runs as smoothly as the others on the MateBook — not measured there: it could not be reached over ssh. On karel (Intel HD 530,
  1280 × 800) the boat race had 42–54 frames a second and the tower race 29–31
- [x] Screenshots of the start, a bump and the end were looked at, at 1280 × 800 and at a phone's 844 × 390, and the race at night too

**Deviations** — The still camera at the end looks at the home island from the sea, not over the course from behind it, so that the sky and the
fireworks fit in, and the cup and buttons stand a little to the left there. Jassu's markings are still a general Rottweiler's, as there was no
photo. The race against a friend was tested with the sea in code, not looked at on two computers. The sounds were not listened to.
