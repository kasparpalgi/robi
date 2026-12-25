> Run with: Opus 5.6 / high
> Machine: mate

# Link to start gaming

## Original Requirement

[NEVER REMOVE]

I see I can in mate at localhost:5173/vanem add new player and <https://sentry.swordfish-trench.ts.net:10000> I can see "Siia saab kutse lingiga." so how to get the link for Robi who's world is at mate and was supposed to be copied to  karel and how now Robi can login to KArel and play from either my mate or from my wife's Windows?

ALso, under "Mida laps öelda saab" add examples eg. add to the game an option for a car to race to another island with a car that can sail and do shorter flights. Or ask something XXXXX and get a joke answer. Etc.

_From Kanban card `766bd4da-797a-47da-ad2a-a022ca4738b3`, moved to the agent list._

_GitHub issue #45 — end the commit subject with `(#45)`._

## Results

**Summary**

*The link.* It is at `/vanem` › **Kutsu mängima** › "Kopeeri oma pere link". Until now only Karel's own `/vanem` had it, and one needed the link
to get there. Now the MateBook's `localhost:5173/vanem` has it too, with "Ava see siin arvutis" beside it.

1. On the MateBook: `localhost:5173/vanem` › Kutsu mängima › "Ava see siin arvutis". That browser is let in from then on.
2. For the Windows computer: "Kopeeri oma pere link", send it there, and open it once in the browser that will be used.
3. There is no login. The game shows the players' faces, and Robi taps the right one. After that the plain address `https://sentry.swordfish-trench.ts.net:10000` is enough.

*The island.* Karel had a copy from 23 December, and nobody had played on it. It now has the MateBook's island of 25 December, both players and the
🛠️ tick (the PIN is the same). What was there before is in `~/robi-data-backup-2026-12-25` on Karel. **Play on Karel from now on**: the island at
`localhost:5173` is a separate copy, and the two do not merge.

*"Mida laps öelda saab"* has a part for 🛠️: three changes to the game (the car that swims and flies a little is the first) and three questions that get a joke.
🛠️ is only in the game on Karel (`MAKER_REPO`), for a player with the tick.

*The closed page* ("Siia saab kutse lingiga.") now says where a parent finds the link.

**Files changed**

- Modified: `src/lib/server/gate.ts` and its test, `src/hooks.server.ts`, `src/routes/vanem/{LinksPanel,VoicePanel}.svelte`, `tests/e2e/parent.e2e.ts`,
  `playwright.config.ts`, `.env.example`, `scripts/README.md`, `CLAUDE.md`, `package.json`, `package-lock.json` (0.36.0)
- Not in git: `FAMILY_LINK` and `GUEST_LINK` in the MateBook's `.env`, and `data/` on Karel

**Verification**

- `npm run check`: 0 errors. `npm test`: 1200 passed, in two halves.
- Browser tests `parent`, `maker` and `reading`: 26 passed, with a new one for the links and the examples (`test-results/vanem-links.png`). The rest were not run: nothing they use changed.
- All six examples were said to the real Kopp: the three changes became tasks, the three questions got a funny answer and no task. Nothing was sent to GitHub.
- Karel, through its public address: 401 without a key. With the family link the game opens, both players are there, and the island is the one of 25 December.
- Not tried: the Windows computer itself.

**Deviations** — None. The car race itself was not made: it was asked for as an example.
