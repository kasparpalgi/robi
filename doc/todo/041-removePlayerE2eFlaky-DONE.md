> Run with: Opus 5.6 / high
> Machine: karel

# One e2e test fails now and then: removing a child in the parent area

## Original Requirement

[NEVER REMOVE]

> Run with: Sonnet 5.6 / medium

# One e2e test fails now and then: removing a child in the parent area

## Original Requirement

Found while running #39. `parent.e2e.ts` › "when the time of one child is up, the other one plays on" failed once in a full run on a Mac (`E2E_GPU=1`, 3 workers): after "Eemalda mängija", the button "Jah, eemalda" never appeared and the test ran into its 300 s. The file alone then passed (14 of 14), with and without the changes of #39. `--repeat-each` does not work on this file: its tests share one PIN.

*GitHub issue #41 — end the commit subject with* `(#41)`*.*

_From Kanban card `2da078c6-bd49-4caa-8255-fb08b765e2b6`, moved to the agent list._

_GitHub issue #41 — end the commit subject with `(#41)`._

## Results

**Summary**

It was a fault of the parent area, not only of the test: a parent on a slow phone could hit it too. "Eemalda mängija"
needs the page's scripts, and there were two moments when a tap on it was lost. Both were made to happen by slowing the
network down, and both end as in the ticket ("Jah, eemalda" is not there). Which of the two it was in the failed run is not known.

- **Another child on the way:** after a tap on the second face, the panel of the first child stays until the data has
  come. The question opened there and was thrown away with that panel. (A quick "Jah, eemalda" would have removed the first child.)
- **The scripts on the way:** the server's page already shows the button, but nothing listens to it yet.

Now "Lisa mängija", "Muuda nägu", "Eemalda mängija", "Jah, eemalda" and "Taasta" (the same fault, before the scripts
are up) are off until the page can answer. In the tests, `save()` also waits for the page that comes after it.

**Files changed** — modified: `src/routes/vanem/+page.svelte`, `src/routes/vanem/ChildPanel.svelte`,
`tests/e2e/parent.e2e.ts` (a new test on a slow connection), `package.json` and `package-lock.json` (0.32.1).

**Verification** (on the Mac)

- `npm run check`: 0 errors. Prettier: clean.
- `npm run test:coverage`: 1153 passed.
- The new test fails on the old page ("Jah, eemalda" not found) and passes on the new one.
- `E2E_GPU=1 npx playwright test parent`, 5 times in a row: 15 passed each time.
- Full e2e, `E2E_GPU=1`, 3 workers: 83 passed (5.8 min).

**Deviations** — None. The file has no acceptance criteria.
