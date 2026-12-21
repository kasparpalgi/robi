> Run with: Opus 5.5 / high
> Machine: mac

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
