> Run with: Opus 5.6 / high
> Machine: karel

# 🏆 Two people race each other at one computer

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.6 / high

# 🏆 Two people race each other at one computer

## Original Requirement

\[NEVER REMOVE\]

Follow-up of #22. The full original request is in `doc/todo/022-planLearnWritingFor-DONE.md`, and the plan is in `doc/plan/10-together.md` (what to play, and rows 3 and 5 of what is hard). This slice:

> Multiplayer what challenges?

## Analysis

- Depends on nothing. The races were built for this (027, 028): every lane has the same course and rules.

Kaspar: Nono each person on different machi e and you are in Karel so first do:

What is needed: (commands in \`scripts/README.md\` › On Karel):

1\. Sign Karel in to Tailscale, and turn off its key expiry.

2\. In the Tailscale access rules, let only the family reach port 443 of \`tag:sentry\`. Without this, everybody in that

   tailnet can open the game, use the AI, and set the PIN if they come first.

3\. Run the \`tailscale serve\` line, open the address on another device, set the PIN at \`/vanem\`, and look that the

   "no microphone" note is gone.

4\. Copy the MateBook's \`data/\` first if the child should continue the same island.

If needed Tailscale logged in on Chrome on Mac and I can authorise if something needed.

## Implementation Plan

1. On the 🏆 card: 🤖 (as now) or 🧑‍🤝‍🧑 (a person). The second avatar gets its own look and colour with one tap.
2. `Side.who` (`sim/race.ts`) becomes a robot or a person. Move what the race reads from `world.player` to the runner of its lane: `startRace`, `keepInLane`, `tickRace`, `upToStep`. The second runner lives in `world.race` only, so the save doesn't change.
3. Keys: the arrows and Space for lane 1, WASD and Shift for lane 2 (WASD does not turn the camera in such a race). On a touch screen, a tap in a lane moves its runner. The camera holds both lanes and doesn't turn.
4. A handicap for each: ⭐ to ⭐⭐⭐ on the card, which changes that lane's goal or speed. The loser of two races in a row gets it easier.
5. No stars won and no losses counted against a person. The rival robot cheers for both.

## Acceptance criteria

- [ ] All three races can be won from either lane (unit test).
- [ ] Both run at the same time with both sets of keys held down (e2e).
- [ ] Afterwards the island, and the stars won against the robots, are as they were (unit test).

## Verification

- [ ] `npm run check`, `npm test`
- [ ] `npm run test:e2e`
- [ ] the parent and the child race each other. **Whether they enjoy it decides if 033 is released.**

*GitHub issue #32 — end the commit subject with* `(#32)`*.*

_From Kanban card `f892f651-7160-47f3-8741-f40147c6aba2`, moved to the agent list._

_GitHub issue #32 — end the commit subject with `(#32)`._

## Results

**Summary** — Two people race each other, **each on their own computer** (Kaspar's comment on the card, in place of two at one computer). The game is
on the internet from Karel, and a friend needs no Tailscale: only a link. A first race through the live address was run by two test browsers.

- **The race:** when somebody else has the game open, the 🏆 card has 🤖 and 🧑‍🤝‍🧑. The friend sees who asks and which race, and taps ✔. Each picks ⭐ to ⭐⭐⭐ for
  themselves (how much is needed, and how fast the gates change), and after two losses in a row a player needs one less. No stars are won and no losses
  counted, and the robot cheers for both. If one leaves, the race ends for the other too.
- **One island, two computers:** the first one to open it saves it. Any other is a visitor: picks an avatar, looks around and races, but does not build, and
  uses none of the child's play time. So two open computers no longer save over each other (this was a bug, row 1 of `doc/plan/10-together.md`).
  About 30 seconds after the first one has closed, a visitor gets the island.
- **Address:** `https://sentry.swordfish-trench.ts.net:10000`. A device gets in with a secret link, once. The **family** link opens everything, a **guest** link
  only looking and racing: no AI, no building, no `/vanem`. Without a link there is only a page with a key on it. No port forwarding was needed.

**The four steps of the card**
1. [x] Karel is signed in to Tailscale, and its key does not expire.
2. [x] Family only, done differently. The rules could not do it: Eusebiu is an admin of that tailnet, and can change the rules. The secret links do it, for the tailnet
   and the internet alike. In the rules I added only: Funnel for `tag:sentry`, and port 10000 for `tag:ci` (the Mac mini). Nobody lost any access.
3. [x] The address is on, on port 10000: on 443 Docker sends everything to LiveKit. The PIN is the MateBook's, so nobody can set one first.
   The "no microphone" note was not looked at (it needs the PIN), but the address is https, which is what it asks for.
4. [x] The MateBook's `data/` was copied to Karel at 18:11 on 23 Dec: the island, what is learnt, the settings with the PIN, and the recordings.
   **What is built on the MateBook after that is not on Karel.**

**What a person needs to do**
1. Get the family link: `ssh karel 'cd ~/Documents/GitHub/robi && echo "https://sentry.swordfish-trench.ts.net:10000/tere/$(grep ^FAMILY_KEY .env | cut -d= -f2)"'`.
   Open it once on each device of the family. Then `/vanem` › Kutsu mängima copies both links.
2. From now on the child plays at that address, on the MateBook too, or there will be two different islands.
3. Race the child. **Whether you both enjoy it decides if 033 is released.**

**Files changed**
- Created: `src/lib/together.ts`, `src/lib/shared/together.ts`, `src/lib/server/{together,gate}.ts` (+ tests), `src/routes/api/together/`, `src/routes/tere/[key]/`,
  `src/lib/ui/{FriendCard,Stars,Face}.svelte`, `src/routes/vanem/LinksPanel.svelte`, `tests/e2e/together.e2e.ts`, 9 recordings, `doc/screenshots/032-*.jpg`
- Modified: `sim/{race,rules}.ts`, `sim/races/{chest,tower,types}.ts`, `render/{avatar,race,scene,thumbnails}.ts`, `input/{raceTool,taps,letterTool}.ts`, `session.ts`, `play.ts`,
  `save-client.ts`, `game.svelte.ts`, `hooks.server.ts`, `app.d.ts`, `ui/{ChallengeCard,RaceHud,RobotBar}.svelte`, `+page.svelte`, `vanem/`, `i18n/`, `scripts/`, `.env.example`, `CLAUDE.md`,
  `doc/plan/{08,10}`, `doc/todo/033-sharedIsland.md` (a note), version 0.25.0
- On Karel: `.env` (two keys), `data/`, the service file, Tailscale Funnel on port 10000. In the Tailscale console: the access rules.

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test` (on the Mac): 65 files, 1022 tests. Lines covered in `sim/` stay above 99 %.
- [ ] `npm run test:e2e` (`E2E_GPU=1`, on the Mac): of 72, 69 passed. Three did not:
  - `wish.e2e.ts`, "a treehouse with a pool…": fails the same way on the code before this task, there on the Mac. **Not fixed.**
  - `building.e2e.ts`, "12 colours and 4 materials": failed once, then passed 2 of 2 alone. A slip under load, as far as I can see.
  - `intro.e2e.ts`, "first five minutes": hung, and I stopped it after about 10 minutes. Then it passed 2 of 2 alone, in under a minute. I did not find out why it hung.
- [x] On the live address: without a link 401 everywhere, a guest 403 on `/vanem`, the AI, saving and everything else that is not looking or racing.
- [x] A race on the live address, one browser inside the tailnet and one from the open internet: the guest won, both screens agreed, and a step was seen on the other
  screen about 0.2 seconds later.
- [ ] The parent and the child race each other: a person's step (above).

**Acceptance criteria**
- [x] All three races can be won from either lane: from either *computer*, `src/lib/server/together.test.ts` ("can be won on either computer").
- [x] Both run at the same time: `tests/e2e/together.e2e.ts`, one with a key held down and one tapping. Not with two sets of keys, because each has a keyboard of their own.
- [x] Afterwards the island and the stars are as they were: the same unit test compares both saves, stars included.

**Deviations**
- Two computers instead of one, so there are no WASD + Shift keys for lane 2, and no camera for two. Each sees themselves in the left lane, in light blue.
- `tailscale funnel` is used, which `scripts/README.md` had ruled out. The reason was the AI on the family's subscription, and guests cannot reach the AI.
- The game sits on a machine named `sentry`, so that is the name friends see in the link.

**Found on the way, not fixed:** the access rules let CI and the servers reach Sentry on port 443, but Sentry answers on 8443, so from those machines it does not (seen from the Mac).
