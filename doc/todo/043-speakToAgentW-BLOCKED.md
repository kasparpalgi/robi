> Run with: Opus 5.6 / xhigh

# Speak to agent w prompt

## Original Requirement

[NEVER REMOVE]

Find robot wheeled. Programmable. ESP32 or similar?

Plan:

Stage 1. Speak. Transcribe. To Claude subscription with prompt and that can:

a) reply and create claude code todo in robi repo and once done reload game dev server with changes

b) only reply

Promp: something like you are speaking to 13 year old boy and be funny and you are triggered from inside the game and the game description and the instructions that you can either create the clothes in the game report to do or you can just reply

Stage 2: open up browser and start extensive research of robot with wheels that is programmable with asp42 or similar so that you can upload code that are by default maybe it already can avoid obstacles and the text speech and should be also possible to program more already is doing that it will use Ai and the same way like in stage 1 and you could tell to come and you could speak to it and such a robot maximum budget I would say $200 Maybe

Finally tell me the URL to play it from karel. If not done yet then see the card where I told on Mac Tailscale open. I came to office and I saw multiple tail scale login pages open and I don't know if the to-do does got it or no at the moment. Tail scale was already logged out but I logged it in again so make sure it's accessible.

_From Kanban card `4c738a05-713e-4deb-b8c6-b01762defc61`, moved to the agent list._

_GitHub issue #43 — end the commit subject with `(#43)`._

## Results

**Summary**

*Stage 1, talk with the agent from inside the game: built, and live on Karel.* A 🛠️ button opens a card where an older child talks with Kopp by voice
or by typing. Kopp answers aloud, jokes for a 13-year-old, and either (b) only replies or (a) offers a change to the game. ✔ turns it into a
GitHub issue and `doc/todo/NNN-slug-TODO.md`, which the kanban runner makes. Karel now looks at `main` every two minutes, builds the new game and
swaps it in (15 seconds the first time), and the child's page reloads by itself at a quiet moment. The card shows ⏳, ✅ or 🙋 for each wish.

*Stage 2, the robot: researched* in `doc/plan/11-robot.md`. The pick is the **Yahboom ESP32-S3-Car**, €159 on amazon.de (about $170). Joining it to our AI is
`doc/todo/044-robotServer.md`, for when the car has come. Nothing was bought.

*The address:* `https://sentry.swordfish-trench.ts.net:10000`. Tailscale on Karel is signed in, its key does not expire, and the game answers from the
open internet. The sign-in pages that were left open can be closed. A new device needs the family link once (`/vanem` › Kutsu mängima).

**What a person has to do**

1. **Sign Claude in on Karel**, as `krl`: `ssh -t karel claude auth login`. Its login has expired, so until then Kopp only says that its
   thinking motor rests, for 🛠️ and for ✨ alike.
2. At `/vanem`, add the older child and tick "Võib muuta mängu ennast 🛠️". It is off for everybody, and Karel has one child now.
3. Decide about the robot.

**Files changed**

- New: `src/lib/shared/maker.ts`, `src/lib/server/{maker,github}.ts`, `src/lib/server/ai/prompts/maker.ts`, `src/routes/api/maker/+server.ts`,
  `src/lib/input/makerTool.ts`, `src/lib/ui/{MakerCard,Newer}.svelte`, `scripts/update.sh`, `scripts/robotisaar-update.{service,timer}`, their tests,
  7 recordings, `doc/plan/11-robot.md`, `doc/todo/044-robotServer.md`
- Changed: the gateway, blocklist and safety check, profile and parent page, session, view, robot bar, `vite.config.ts` (looks for a new version every
  minute), `.env.example`, `CLAUDE.md`, `scripts/README.md`, plan 04, 06, 08
- On Karel: `MAKER_REPO` in `.env`, and the user timer `robotisaar-update.timer`

**Verification**

- `npm run check`: 0 errors. `npm test`: 1199 passed. `npm run test:e2e` with the graphics chip, on Karel: 88 passed.
- Eight sentences to the real Claude on the Dell: jokes, sensible tasks, and no to the time limit, the PIN and weapons. An answer takes 7–17 seconds.
- `update.sh` in a sandbox: update, nothing new, only docs, broken build, no answer (back to the old game), mended. Then for real on Karel.
- Live, through the family link: the game opens, 🛠️ is configured, and a child without the switch gets 403.
- **Not tried for real:** ✔ all the way to GitHub. It would have put a made-up task in the live queue. Tested with a stand-in; `gh` on Karel may write to the repository.

**Deviations**

- ✔ before a task is made. The request has Kopp make it at once, but speech recognition mishears, and each task costs an agent's run.
- The repository is public, so only Kopp's own wording goes there, never the child's words. At most 5 tasks a day.
- Tasks may not touch the parent's area, play time, the gate, the safety rules or keys. The six-year-old plays the same game.
- The research was done with web search: the browser extension was not connected, so no browser was opened. Delivery to Estonia shows only at Amazon's checkout.
- `parent.e2e.ts`: the gear test waits longer for the page, because it failed on a slow machine though the page did open.
