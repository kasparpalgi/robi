> Run with: Opus 5.6 / medium
> Machine: mate

# Next tasks

## Original Requirement

[NEVER REMOVE]

First add from this computer's temp/secrets.txt the Azure and add to Mac .env and this computer .env then look undone cards in backlog, update following tasts if needed and update below the messy and a lot not accuratte and repeating what needs to be done next and what can be done by AI agent what next todo tasks can be done before Robi records his voice.

Also the voice recording make sure is so that it will be in steps where it is written what must he say then I say to hin that he needs to say that and when I click record then machine says: Robi ütle nüüd and will wait the kid to say.

The todo tasks for me that need clean up:

> &gt;So do the recording and the voice setup on the Matebook if that's where he plays.

Can I flush the data folder to start from zero after my own initial testing? Can I copy data folder to another machine to continue from same place there?

1. 015, AI building and talking: do this first. It was blocked waiting for 014, which is now done, so move its card back to the agent list. With it, he can ask for something like "suur puumaja kolme liumäega" and get all of it. Today a spoken wish becomes only one building. The card is set to run on karel, which needs Node 25 or newer; its Node 22 failed the tests last time.
2. 021, split the game page: a small cleanup with nothing new to see. Do it after 015, not at the same time, because both change the same file.
3. Play it with your son and write down what he tried, loved and got stuck on, in doc/playtests/[M3.md](http://M3.md).
4. 017, plan the next milestones: only after that session, because it's built on those notes.

These two need a decision from you first:

- 020, "Aita": what should he see when a robot helps? I'd have it finish a build that ✋ stopped halfway. Once you've decided, it can run any time after 015.
- 022, learning to write and multiplayer: the card has no description yet. Add a few sentences about what you want before running it.

\--

What you need to do

1. Add AZURE_SPEECH_KEY and AZURE_SPEECH_REGION to the .env on your Mac, then restart the game server. I suggest starting with Azure's free F0 tier (5 hours a month). The Chrome I could reach wasn't signed in to Azure, so I couldn't create the key.
2. Open the game at <http://localhost:3000> on the server itself, or over https. Browsers block the microphone on plain http from another computer.
3. Record the 10 wishes with your son on /vanem/haal and press "Võrdle teenuseid".
4. In /vanem, choose the best service, tick the box and save.

\--

Task 015 is done and pushed (694ae66, version 0.16.0). The child can now ask for things in their own words, and the robots build them or answer in Estonian.

What works now

- Wishes: the child says a wish with 🎤, or you type it at /vanem. The robot starts thinking at once and a see-through build appears; in the live test that took 6.5 seconds. ✔ builds it and one ↶ removes it all.
- Impossible wishes: "Ma tahan lendavat autot" gets "Kas ehitan sulle raketi?", and ✔ builds the rocket.
- Memory: the next day a robot says, for example, "Eile ehitasime järve äärde puumaja. Mida täna ehitame?"
- Subscription: the AI runs on the signed-in Claude subscription by default, so it costs nothing extra.

There's a live recording in doc/screenshots/015-wish.gif.

Checks

- Unit tests: all 823 pass.
- Browser tests: 50 of 51 passed. I fixed the failing one and it passed when I re-ran the 15 AI, wish and parent-area tests. I didn't repeat the other 36 after the last small edits.
- Live AI test: 66 of 68. The two misses were sensible builds, just not the exact ones the test expects.

What you need to do

1. Sign in to claude on the machine that runs the game, as the same user.
2. If the game already has saved settings there, choose the subscription at /vanem → "Kes vastab". Otherwise it keeps using the API key.
3. Play it with the child and fill in doc/playtests/[M3.md](http://M3.md).

Is it only on [localhost](http://localhost)?

Not quite. It runs on your own computer, and other devices at home can open http://:3000. The microphone only works on that computer itself or over https.

To play from anywhere, use your own server, Karel. The free Vercel and Cloudflare app hosting don't fit, because the game needs a server that is always on and saves files to disk.

- Family only: run the game on Karel with Tailscale. It's private, gives you https so 🎤 works, and is free for personal use as far as I know. Karel needs Node 25 or newer.
- Open to others: put a Cloudflare Tunnel in front of Karel. The AI must then use an API key with a spending limit, because the subscription is only for your family.

Multiplayer doesn't exist yet, and hosting alone won't add it. Today each browser runs its own copy of the island. Playing together needs a shared world on the server, live connections and player sign-in, plus a safety decision because the plan currently has no online play. I'd start with Karel and Tailscale, then plan "two family members on one island" as its own task.

I also saved your note: if a tool is missing, I'll just install it. Playwright's video recorder is now installed here.

\--

Next is 016, voice input, then a play session with the child. The code for 016 is finished, but it's blocked on you, and 🎤 is the natural way for a child to use the new wishes.

Your part (016):

1. Create a free Azure Speech key ([portal.azure.com](http://portal.azure.com) → Speech service → F0). Put AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in the .env on the Mac, then restart the game.
2. At /vanem, record the 10 test wishes with the child and press "Võrdle teenuseid" to test how well Azure understands them.
3. Choose the service under "Häälega rääkimine" and turn it on.
4. Let the child play for 15 minutes and fill in doc/playtests/[M3.md](http://M3.md).

If you sign in to Azure in Chrome, I can do step 1 with you. You can also skip voice for now and type the wishes at /vanem, so the play session doesn't have to wait.

After that, in this order:

┌──────┬───────────────────────────────────────────┬────────────────────────────────────────────────────────────────────────┐ │ Task │ What │ Why then │ ├──────┼───────────────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤ │ 021 │ Split the big game page into smaller │ I can do it now while you do 016. It makes later work easier, but the │ │ │ files │ child won't see a difference. │ ├──────┼───────────────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤ │ 017 │ Plan the next features: inventing things, │ It needs your play session notes, so we build what the child actually │ │ │ adventures, weather │ enjoys. │ ├──────┼───────────────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤ │ 022 │ Plan multiplayer and learning to write │ The card has no description yet. Add a few lines: who plays together, │ │ │ │ and what writing should the child learn? │ ├──────┼───────────────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤ │ 020 │ Robots help when asked ("Aita") │ Small extra. First we need to decide what "helping" looks like. │ └──────┴───────────────────────────────────────────┴────────────────────────────────────────────────────────────────────────┘

Putting the game on Karel has no task yet. I'd do it before multiplayer, and it would also give you 🎤 on other devices at home.

To start now, type /dev-kit:todo 021.

_From Kanban card `f80cbfa3-7f62-4449-b7cf-b35820b58f28`, moved to the agent list._

_GitHub issue #23 — end the commit subject with `(#23)`._

## Results

**Summary** — The Azure key is on both machines and works, the recording page goes in steps and says "Robi, ütle nüüd!",
the backlog cards are up to date, and the messy list above is replaced by the one below.

### What to do next (replaces every list above)

Already done, so ignore it above: 015 (AI building and talking), 021 (split the game page), the Azure key.

**An agent can do these now, before Robi records anything.** Move the card to the agent list, in this order:

| Card | What | Needed from you |
| --- | --- | --- |
| 020 "Aita" | A robot finishes a build that ✋ stopped halfway | Moving the card accepts that idea. A comment changes it |
| 024 Game on Karel (new) | Play on other devices at home, with 🎤, for the family only | First sign in to Tailscale on Karel: `sudo tailscale up`. Skip the card if the MateBook is enough |
| 022 Writing and multiplayer | Writes the plan and the next cards, builds nothing | Nothing, but answers to the 3 questions on the card make it better |

**You and Robi, on the MateBook.** These do not wait for the cards above:

1. Start the game again so that it reads the new key: `git pull`, `npm run build`, `npm start`, then open `http://localhost:3000` on
   the MateBook itself.
2. `/vanem` → "Salvesta lapse hääle näited…". For each of the 10 steps, tell Robi what to say and press "Salvesta". The game says
   "Robi, ütle nüüd!", waits for him and stops by itself.
3. Press "Võrdle teenuseid". Then `/vanem` → Häälega rääkimine: choose Azure Speech, tick the box, save.
4. Let him play for 15 minutes and fill in `doc/playtests/M3.md`. This works without voice too: type his wishes at `/vanem`.

**Only after the play session:** 017, planning the next features (inventing, adventures, weather). It is built on those notes.

### Your questions

- **Can I empty the data folder after my own testing?** Yes. Stop the game and close its browser tabs first, because an open game
  saves its island again. Delete `data/worlds/` for a new island with the same PIN and settings, or all of `data/` to start from zero.
- **Can I copy it to another machine and go on there?** Yes. Copy the whole `data/` and `.env`, use the same game version, and play
  on only one of them, because two copies do not merge. The steps are in `doc/plan/08-parent-and-costs.md` › The data folder.
- **Record on the MateBook?** Yes, if he plays there. Recordings and settings stay in that machine's own `data/`.

**Files changed**
- created: `src/lib/input/ear.ts` (+ test), `static/voice/ui.sayNow.ogg`, `doc/todo/024-hostOnKarel.md`
- modified: `src/routes/vanem/haal/+page.svelte`, `src/lib/input/mic.ts`, `src/lib/audio/voice.ts` (+ test), `src/lib/i18n/et.ts`,
  `static/voice/manifest.json`, `tests/e2e/parent.e2e.ts`, `CLAUDE.md`, `doc/plan/08-parent-and-costs.md`,
  `doc/todo/{016,017,020,022}*`, `package.json` and its lock (0.17.0)
- outside git: `.env` on the MateBook and on the Mac (`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`)

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm run test:coverage`: 53 files, 829 tests passed; `sim/` lines 99.58 %.
- [x] `npm run test:e2e` (`E2E_GPU=1`): 50 of 51 passed. The one that failed, "a treehouse with a pool and three slides…"
  (`wish.e2e.ts:84`), looks for a robot's bubble that is only up for a moment, and the next one was already showing. Repeated alone
  6 times, it passed 6 times, so it looks like a timing problem in the test. It was not run on the old code to compare.
- [x] The recording page: the e2e test presses "Salvesta", waits for "Robi, ütle nüüd!", and the recording ends by itself
  (2 seconds, `doc/screenshots/023-record-steps.png`). The microphone was a recorded voice: nobody has spoken into a real one yet.
- [x] The Azure key: accepted by Azure, and `npm run eval:stt` on synthetic voices got 9/10 orders right, and 10/10 pitched up 30 %.
  Expect worse from a real child. `.env` has the same checksum on both machines.

**Deviations**
- The top of this file is left as it was, because it is the history. The cleaned-up list is in these Results.
- The page no longer says the wish by itself, because the parent does. "🔊 Näita ette" still says it.
- The key is still in `temp/secrets.txt` too (git-ignored). It can be deleted.
