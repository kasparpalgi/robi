> Run with: Sonnet 5.5 / low

# A save asked for during another save is dropped

## Original Requirement

Follow-up of #9, found while running its end-to-end tests. The world must never lose what the child built (#7).

## Analysis

- `flush()` in `src/lib/save-client.ts` returns at once while `working` is true, and `working` stays true for 0.8 s after
  the write (`SHOWN`, for the cloud icon). A change made in that window waits for the 30-second timer.
- At the end of a session (`ended` in `src/routes/+page.svelte`) the page calls `flush()` and then `stop()`. If a save
  was running, the last blocks are never stored: `stop()` also removes the page-hide beacon.
- It makes the e2e test "restoring yesterday's snapshot brings that world back" fail now and then (1 of 2 runs without other load).

## Implementation Plan

1. A `flush()` during a save waits for it, then saves again if something changed. The 0.8 s of the cloud icon must not hold it up.

## Acceptance criteria

- [ ] A change made while a save is running is stored by a `flush()` called at that moment (unit test).
- [ ] "restoring yesterday's snapshot…" passes 5 times in a row.

_GitHub issue #18 — end the commit subject with `(#18)`._

## Results

**Summary** — `flush()` in `src/lib/save-client.ts` puts each save in a queue: one asked for during another runs right after it, and
does nothing when nothing changed. The 0.8 s of the cloud icon runs on its own timer and holds up no save. Done together with
#11, whose e2e run failed on it.
**Files changed** — `src/lib/save-client.ts`, new `src/lib/save-client.test.ts`.
**Verification** — `npm run check` and `npm test` green.
**Acceptance criteria**
- [x] A change made while a save is running is stored by a `flush()` called at that moment: `save-client.test.ts`. It fails on the old code.
- [x] "restoring yesterday's snapshot…" passed 5 times in a row, each on a fresh server.

**Deviations** — None
