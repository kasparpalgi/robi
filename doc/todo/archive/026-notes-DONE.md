> Run with: Opus 5.6 / high
> Machine: dell

# Peenar and camera after me testing

## Original Requirement

[NEVER REMOVE]

1. Asked to click on "Peenar" but moving with mouse does 2 things: change where you see and also where you click. Not suree what's the best solution for that, either change where you see with AWSD keys or click somewhere to be able to turn on/off camera mouse change or maybe both. Not sure.
2. It said to click on "Peenar" but man it took me adult time to find or understand what that is. Somehow need to hint that.
3. Where is the instructions what is the goal that must be achieved in the game or where is the challenge part that must be completed to not have to start all over. There then in the future task multiplayer will be planned but even before challenging with each other shall be with machine and ability to set difficultly.

_From Kanban card `0fb36e7b-3505-4c5f-83bb-3d9d9b204add`, moved to the agent list._

_GitHub issue #26 — end the commit subject with `(#26)`._

## Results

**Summary**

1. **Camera and mouse.** Both of your ideas are in. A mouse press is now always a click, however much the hand slips. WASD turns the
   camera and the arrow keys walk. The new 👀 button lets the mouse drag the view while it is on. The view stays where the child
   turned it until the avatar walks. A finger on a touch screen still drags as before.
2. **"Peenar".** The hand pointed at bare grass, because the bed was half outside the picture, and a thirsty bed showed no carrots.
   Now the camera turns to the bed, a big bright carrot stands in it, the hand points at it, and Tilk says at once "Vajuta
   sinna, kus on suur porgand!".
3. **Goal and challenge.** There was none: the plan left out losing on purpose. A short "Kuidas mängida?" for the grown-up
   is now in `/vanem`. The challenge itself is two Backlog cards: `027-challengeAgainstRobot.md` (a tower race against Kopp with
   ⭐/⭐⭐/⭐⭐⭐, where only the race can be lost, never the island) and `028-moreChallenges.md`. Multiplayer (#22) comes after them.

**Files changed**

- Created: `src/lib/render/camera.test.ts`, `src/routes/vanem/Howto.svelte`, `static/voice/ui.look.ogg`, the cards 027 and 028
- Modified: `input/keys.ts`, `input/pointer.ts`, `input/taps.ts`, `play.ts`, `game.svelte.ts`, `render/camera.ts`, `render/scene.ts`,
  `sim/onboarding.ts`, `sim/catalog/farm.ts`, `ui/Hud.svelte`, `routes/+page.svelte`, `routes/vanem/+page.svelte`, the strings and
  the recording of `tilk.tapBed`, the tests, `CLAUDE.md`, `doc/plan/`, version 0.19.0

**Verification**

- `npm run check`: 0 errors. `npm run test:coverage`: 845 passed, 99.6 % of lines in `sim/`.
- Browser suite on the MateBook's graphics card (4.3 min): 49 of 52 passed, among them the whole intro. Of the other three:
  - the new mouse test measured too late. Fixed, then 4 of 4 passed.
  - "500 blocks do not slow the frame rate down" was just under its limit once (35.5 against 36.7 fps), then 4 of 4 passed.
  - "a child builds with all 12 colours…" **is still unreliable, and was before this task**: in 12 runs each it failed 5 times
    on the old code and 6 times on the new, usually at the 48th block. Not fixed here.
- Not tried by a person yet: whether the child finds the bed and understands 👀.

**Deviations**

- WASD no longer walks. Only the arrow keys do.
- `ffmpeg` was missing on the Dell and is now installed. The Dell's graphics are too slow for the browser suite (about an hour),
  so it ran on the MateBook in a temporary folder, since removed. The tests need Node 25 or newer; the Dell's default is 24.
