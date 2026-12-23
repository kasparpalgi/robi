> Run with: Opus 5.6 / high
> Machine: karel

# One island on two computers: plan it, and stop two open games from overwriting each other

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# One island on two computers: plan it, and stop two open games from overwriting each other

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #22. The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md` (what is hard, all rows). This slice:

> Multiplayer what challenges?

## Analysis

- Release it only if 032 was fun. Step 1 is worth doing on its own if the game is ever open on two devices (024).

## Implementation Plan

Too big for one session. This one builds step 1, and splits the rest into follow-up files.

1. **Now a bug:** two browsers with the same world open save over each other. The server remembers who has it open (a heartbeat with a random id of the page). The second one shows a kind picture ("Saar on juba lahti teises arvutis") and opens when the first one closes.
2. Choose the connection (WebSocket through adapter-node's server, or server-sent events and POST) after reading the current docs, and try it over Tailscale.
3. Follow-ups, in this order: `players` in place of `player` with a save migration; the server puts commands in order for each tick and `hashWorld` compares; ↶ only for one's own; a profile with a face and a colour (time limit, reading, race level); then the first game for two, "Loe ja leia".

## Acceptance criteria

- [ ] Two browsers on one world: nothing either of them built is lost (e2e with two pages).
- [ ] A crashed or closed game frees the island within 30 seconds (unit test on a fake clock).
- [ ] The rest is split into suffixless files of one session each.

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`

*GitHub issue #33 — end the commit subject with* `(#33)`*.*

_From Kanban card `deec6b18-3f63-45a5-9cfb-527402a5650b`, moved to the agent list._

_GitHub issue #33 — end the commit subject with `(#33)`._

## Results

**Summary** — Two open computers can no longer lose each other's work. Most of step 1 came with 032 (a second page on the island is a visitor). Reading
it again showed three holes, now closed:
- **A computer that had been asleep still saved over the other one.** When it woke, it learnt that the island was somebody else's, reloaded, and the reload
  itself sent its old island to the server. Now each save says which page it is from, and the server refuses it (409) if another page has had the island since.
  What was built there and not saved is not thrown away: it is a copy at `/vanem` › Varukoopiad, "(teises arvutis, saarele ei jõudnud)".
- **A crashed game kept the island for up to a minute.** Now it is at most 30 seconds after its last sign of life, crashed or closed.
- **After a restart of the server a visitor could get the island** before the one who had it was back. Now the one who had it gets it.

Also: the visitor now hears and sees why there is nothing to build with (Kopp: "Saar on juba lahti teises arvutis. Täna oled sina külas!",
`doc/screenshots/033-visitor.jpg`). And "Taasta" at `/vanem` now also works while the game is open on another computer: that game starts again with the copy.

**Step 2, the connection** — server-sent events and POST, as built in 032, where it was tried over Tailscale: about 0.2 seconds from screen to screen. Not measured again.

**Step 3, the rest** — five files, one session each, for the Backlog: `034-manyPlayers`, `035-oneOrder`, `036-ownUndo`, `037-profiles`, `038-readAndFind`.
**Release them only if you and the child enjoyed the race of 032.**

**What a person should know**
- **The game on Karel is not updated yet.** The commands are in `scripts/README.md` › On Karel › Update it. Do it when nobody is playing.
- If a computer has no connection for about half a minute while somebody else has the game open, the other one gets the island. What was built without a
  connection is then a copy at `/vanem`. Two different islands can't be put together before `035`.
- While testing, I copied the project to the Mac and the MateBook over ssh, and `.env` with its keys went along by mistake. It was there for about 10 minutes, and I have deleted it from both.

**Files changed**
- Modified: `src/lib/{together,save-client,session}.ts`, `src/lib/server/together.ts` and `store/worlds.ts` (+ tests), `src/routes/api/{together,world}/+server.ts`,
  `src/routes/vanem/+page.{server.ts,svelte}`, `src/lib/i18n/lines/kopp.ts`, `static/voice/manifest.json`, `tests/e2e/together.e2e.ts`, `CLAUDE.md`,
  `doc/plan/{05-data-models,10-together}.md`, version 0.25.1
- Created: `static/voice/kopp.visitor.ogg`, `doc/screenshots/033-visitor.jpg`, `doc/todo/034…038`

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 65 files, 1029 tests (on `mate`).
- [x] `npm run test:e2e` with `E2E_GPU=1`: 73 of 73, 43 of them on the Mac and 30 on `mate`. The treehouse wish that failed in 032 on the Mac passed on `mate`. It was not run on the Mac this time.
- [x] By a script in two browsers: the copy is in the list at `/vanem`, and "Taasta" makes the open game start again with it. No test in the repo covers this page.

**Acceptance criteria**
- [x] Two browsers on one world: nothing either of them built is lost. `tests/e2e/together.e2e.ts`, "a computer that was asleep does not save over what was built on
  the other one meanwhile": each builds in turn, and all that was saved is on the island. The block built while asleep is in the copy, not on the island.
- [x] A crashed or closed game frees the island within 30 seconds: `src/lib/server/together.test.ts`, "a game that crashed / closed frees the island within 30 seconds".
- [x] The rest is split into suffixless files of one session each: `034` to `038`.

**Deviations**
- The second page is not stopped at a picture, but is a visitor who can look and race (032). The picture and the sentence come as Kopp's line.
