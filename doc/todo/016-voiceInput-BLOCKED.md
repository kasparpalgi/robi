> Run with: Opus 5.5 / high

# Estonian voice input: hold to talk, choose the speech-to-text provider by testing

## Original Requirement

[NEVER REMOVE]

> Run with: Opus 5.5 / high

# Estonian voice input: hold to talk, choose the speech-to-text provider by testing

## Original Requirement

NOTE: create in app way for boy to enter voice samples and what to tell to get it working.

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in `doc/plan/` (read `02-child-experience.md` › Voice). This slice:

> Use voice commands in Estonian. … Voice input should be optional, not mandatory. … Support spoken Estonian input … where technically practical. … Optional speech-to-text … services.

## Analysis

- Depends on: 015.
- Affected files: `src/lib/server/speech/stt.ts` + `providers/{azure,openai,uthpc}.ts`, `src/routes/api/stt/+server.ts`, `src/lib/ui/TalkButton.svelte`, `src/lib/input/mic.ts`, `src/lib/sim/robots/offlineMatch.ts` (fuzzy matching).
- Candidates (checked 20 Dec 2026): Azure Speech `et-EE` (real-time $1 an hour, free F0 tier 5 hours a month); OpenAI transcription; UT HPC `whisper-large-v3-turbo-et` (€0.0001 a second, needs ETAIS access, which may be research-only); tartuNLP `whisper-large-v2-et-children` (self-hosted, needs a GPU, about 1 word in 6 wrong for children).
- **A person's step:** the parent records 10 short wishes by the child (WAV) into `data/stt-samples/` (git-ignored, never committed). Without them, test with the parent's own voice and say so in Results.

## Implementation Plan

1. `SttProvider` interface: `transcribe(audio: Blob, lang: "et") → { text, ms }`. Adapters for the providers whose keys are set.
2. `npm run eval:stt`: transcribe every sample with every configured provider and print the word error rate against `samples.json` and the latency. Recommend one in Results. The parent sets it in the parent area.
3. 🎤 Räägi (only when the parent turns voice input on): hold to record (a max of 8 s, a visible "listening" ring and pulse), release to send.
4. Matching: first the fuzzy match against the known words (robot names, jobs, things, with edit distance), then the LLM (015).
5. Always read back with icons + ✔ ✖ before acting ("Kas Kopp ehitab torni?"). Two misses in a row → show the picture builder instead.
6. Audio is never stored on the server. Only the text goes into the AI log.

## Acceptance criteria

- [ ] `npm run eval:stt` prints a word error rate and latency per provider for the samples (output in Results).
- [ ] Holding 🎤 and saying "Kopp, ehita torn" shows the read-back with icons, and ✔ builds a tower (manual test, GIF).
- [ ] With voice input off, the 🎤 button is not shown and everything still works by tapping (e2e).
- [ ] No audio file is written under `data/` by `/api/stt` (test).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run eval:stt`

_From Kanban card `9441bb00-8c5c-4bd4-a52d-39b3f2a602b5`, moved to the agent list._

_GitHub issue #16 — end the commit subject with `(#16)`._

## Results

**Summary** — Voice input works from microphone to finished tower, and there is a page where the child records the
test wishes. It is switched off until a person adds a key, records the child and chooses a service.

- **Recording page for the child** (`/vanem/haal`, from your note): a wish in pictures, 🔊 says it, the child holds 🎤
  and repeats it, hears themselves and gets a star. 10 wishes. Below, for the parent: "Võrdle teenuseid" (orders
  understood, wrong words, time per service) and "Kustuta kõik näited".
- **"Häälega rääkimine" in `/vanem`**: the switch, the service, a warning when the browser refuses a microphone at
  this address, step-by-step setup ("Kuidas hääl tööle saada") and what the child can say ("Mida laps öelda saab").
- **In the game**: hold 🎤 (at most 8 s, a red pulsing ring once the microphone is really on) → `/api/stt` → the
  command builder shows robot + job + thing, reads the sentence aloud, "Kas sain õigesti aru?" → ✔ or ✖.
- **Matching** (`sim/robots/hear.ts`): known words with 1–2 wrong letters, compounds split in two, words glued
  together, "suur"/"väike". Only when that finds nothing does it ask `/api/ai/plan`. Two misses in a row → the pictures.
- **Providers**: Azure, OpenAI (`gpt-transcribe`; the `gpt-4o-transcribe` models shut down on 26 Feb 2027) and UT HPC.
  `UTHPC_BASE_URL` points the last one at a server at home, so no recording leaves the house.
- Replies to the child now go before the robots' chatter with each other (`voice.say(…, answer)`).

**`npm run eval:stt`** — No provider key and no recording of a person was available. What was measured is the open
model that UT HPC serves (TalTech `whisper-large-v3-turbo-et-verbatim-2604`), run on the CPU of tservo (an HP desktop) through the
`uthpc` adapter. The samples are **synthetic**: 10 Neurokõne voices, and the same ones pitched up 30 %. They are not
a child, so expect worse from a real one. Azure and OpenAI have only been tested against fake replies.

| samples | setup | word error rate | right order | median |
| --- | --- | --- | --- | --- |
| voices | as published (30 s window) | 15.2 % | 10/10 | 10.6 s |
| pitched up | as published | 33.3 % | 8/10 | 10.5 s |
| voices | 10 s window, greedy | 15.2 % | 9/10 | 2.7 s |
| pitched up | 10 s window, greedy | 30.3 % | 9/10 | 2.7 s |

The first two rows are from before glued words ("Uurikoobast") were handled. The times are that desktop's, not UT HPC's.

**Recommendation** — provisional, because only one model was measured: start with **Azure F0** (free, 5 hours a month, no research
access needed) and let the comparison on the child's own recordings decide.

**Files changed**
- created: `src/lib/server/speech/{stt,samples}.ts` (+ tests), `src/lib/server/speech/providers/{types,azure,openai,uthpc}.ts`,
  `src/lib/server/env.ts`, `src/lib/shared/wav.ts` (+ test), `src/lib/input/{mic,talk}.ts` (+ `talk.test.ts`),
  `src/lib/sim/robots/hear.ts` (+ test), `src/lib/ui/{HoldToTalk,TalkButton}.svelte`, `src/routes/api/stt/`,
  `src/routes/api/parent/samples/`, `src/routes/vanem/{VoicePanel.svelte,services.ts}`, `src/routes/vanem/haal/`,
  `scripts/eval-stt.ts`, 14 recordings in `static/voice/`, `tests/fixtures/speech/tower.wav`, `doc/screenshots/016-voice.gif`
- modified: `+page.svelte`, `game.svelte.ts`, `play-clock.ts`, `/api/play`, `/vanem`, `audio/voice.ts`, `offlineMatch.ts`,
  `server/ai/index.ts`, `i18n/et.ts`, `i18n/lines/kopp.ts`, `playwright.config.ts`, e2e tests, `.env.example`, `CLAUDE.md`,
  `doc/plan/{06,08}`, `package.json` (0.15.0)

**Verification**
- [x] `npm run check`: 0 errors, 0 warnings.
- [x] `npm test`: 51 files, 799 tests. Coverage of `sim/` lines 99.4 %.
- [x] `npm run test:e2e` (`E2E_GPU=1`): all 47 passed. After the last change to `hear.ts`, the parent, AI and voice files
  were run again (15 passed), not the other 32 tests.
- [x] `npm run eval:stt`: runs; output above, on synthetic samples only.

**Acceptance criteria**
- [ ] `npm run eval:stt` prints a word error rate and latency per provider: it does, but only for one model and on
  synthetic samples. Azure, OpenAI and the real UT HPC service need keys, and the samples need the child.
- [x] Holding 🎤 and saying "Kopp, ehita torn" shows the read-back with icons, and ✔ builds a tower:
  `doc/screenshots/016-voice.gif`, with real speech recognition (the home model) and a recorded voice as the
  microphone. Also the e2e test "🎤 is there only when the parent turns it on…". Nobody has spoken into a real microphone yet.
- [x] With voice input off, 🎤 is not shown and everything works by tapping: the same e2e test, before and after the
  switch, plus the other e2e tests, which never turn it on.
- [x] No audio file is written under `data/` by `/api/stt`: `stt.test.ts` › "stores the text only, never the
  recording", and the e2e test looks through the server's data folder.

**Deviations**
- ✔ is pressed twice for a build: once for the order, once for its spot, as in the command builder.
- The read-back is the command builder's sentence ("Kopp ehitab torni.") and then "Kas sain õigesti aru?".
- An AI plan with several parts becomes its first structure only. The whole plan needs the rest of 015.
- Speech costs are in the AI log but not in the AI budget; the limits are 20 recordings a minute and 400 a day.
- Fixed on the way: `parent.e2e.ts` was already failing since 014 added a second "Salvesta" button.

**What a person needs to do**
1. Put a key in the `.env` on the Mac (it syncs from there): `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`, from
   portal.azure.com → Speech service → F0. The connected Chrome was not signed in to Azure. Restart the server.
2. Open the game on the machine that runs it (`npm run dev` → `http://localhost:5173`, `npm start` → `:3000`) or over https; a browser gives no microphone
   to plain http from another machine. `doc/plan/08-parent-and-costs.md` has the ways round it.
3. `/vanem` → "Salvesta lapse hääle näited…": record the 10 wishes with the child, then "Võrdle teenuseid".
4. `/vanem` → Häälega rääkimine: choose the best service, tick the box, save.

## Update, 22 Dec 2026 (#23)

- Step 1 above is done: the Azure key (F0, northeurope) is in `.env` on the MateBook and the Mac, and Azure accepts it.
- `npm run eval:stt` with the real Azure service, on the game's own synthetic narrator voice (not a child): 9/10 orders right,
  21.2 % wrong words, median 0.58 s; pitched up 30 %: 10/10, 24.2 %, 0.56 s.
- `/vanem/haal` now goes in steps: the parent says what to say and presses "Salvesta", the game says "Robi, ütle nüüd!" and waits.
- Left for a person: steps 3 and 4 above.
