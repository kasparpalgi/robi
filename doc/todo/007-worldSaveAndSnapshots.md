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
