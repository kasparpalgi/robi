> Run with: Sonnet 5.5 / medium

# Persistent world: server save, autosave, daily snapshots

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in
`doc/plan/` (read `03-architecture.md` and `05-data-models.md`). This slice:

> Persistent world storage. … Return to the same world and continue where they left off. … Save and restore world state.

## Analysis

- Depends on: 003.
- Affected files: `src/lib/server/store/worlds.ts` (+ test), `src/routes/api/world/+server.ts`,
  `src/routes/api/world/snapshots/+server.ts`, `src/lib/save-client.ts`.
- Storage is JSON files in `data/` (git-ignored). No database.

## Implementation Plan

1. `server/store/worlds.ts`: `load(id)`, `save(id, json)` with a zod check, atomic write (tmp + rename) and
   size limit 5 MB, `snapshot(id)` once per day to `snapshots/YYYY-MM-DD.json` (keep 30), `list`, `restore`.
   The data folder comes from `DATA_DIR` (default `./data`).
2. API: `GET/PUT /api/world` (the current world, id `main`), `GET /api/world/snapshots`. Restore is parent-only, so it comes in 008.
3. Client: load on start (create a new world from a random seed if none exists), autosave every 30 s when something
   changed, and on `visibilitychange`/`pagehide` (`sendBeacon`). A small cloud icon shows a pulse when saving. No text.
4. If the server is unreachable, keep playing and retry. Never show an error to the child.

## Acceptance criteria

- [ ] Build something, reload the page: it is all still there (e2e).
- [ ] Killing the server mid-write never leaves a broken `world.json` (test with an interrupted write).
- [ ] One snapshot per day is kept, at most 30 (unit test with a fake clock).
- [ ] With the server stopped, the game keeps running and saves once it is back (e2e).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e`

_GitHub issue #7 — end the commit subject with `(#7)`._

## Results

**Summary** — The world now lives on the server. `server/store/worlds.ts` loads, validates (zod) and saves `data/worlds/<id>/world.json` atomically (fsync + rename, 5 MB limit), keeps one snapshot a day (first save of the UTC day, newest 30) and can list and restore them. `GET/PUT/POST /api/world?id=` (id defaults to `main`; GET answers 204 when nothing is saved so the console stays clean; POST is for `sendBeacon`) and `GET /api/world/snapshots`. The client (`save-client.ts`) loads the world on start or creates one from a random seed, saves every 30 s when something besides the clock changed, and on `visibilitychange`/`pagehide` by beacon. A cloud icon pulses while saving. On a failed save it retries after 5 s and the child sees nothing. A world is never saved over a server whose answer is unknown (server down at start) or a damaged file; if the server turns up with a world after an offline start, the page reloads into it. The e2e tests (`?test`) still use a fixed unsaved world; `?test&world=<id>` turns saving on. Playwright uses its own `DATA_DIR`.
**Files changed** — created: `src/lib/server/store/worlds.ts` (+ `.test.ts`), `src/routes/api/world/+server.ts`, `src/routes/api/world/snapshots/+server.ts`, `src/lib/save-client.ts`, `src/lib/ui/SaveIcon.svelte`, `tests/e2e/persistence.e2e.ts`. Modified: `src/routes/+page.svelte`, `src/lib/game.svelte.ts`, `tests/e2e/robi.d.ts`, `playwright.config.ts`, `package.json` (0.6.0).
**Verification** — `npm run check` 0 errors; `npm test` 18 files, all pass; `npx playwright test`: the full suite passed except two tests that I fixed (a 403 from the missing JSON content type, and a 404 console error), then `island` and `persistence` re-ran green.
**Acceptance criteria**
- [x] Build, reload, still there — `persistence.e2e.ts` "what a child built is still there after a reload".
- [x] A killed write never breaks `world.json` — `worlds.test.ts` "survives a write that was cut off" (half-written temp file left behind; writes go through tmp + rename).
- [x] One snapshot a day, at most 30 — `worlds.test.ts` "keeps one snapshot per day, at most 30" (fake clock).
- [x] Server away: the game keeps running, saves when it is back — `persistence.e2e.ts` "the game keeps running with the server away…" (requests aborted, then restored; the retry saves within 5 s).
**Deviations** — GET answers 204, not 404, for "no world yet". Restore exists in the store but has no API route (parent-only, task 008).
