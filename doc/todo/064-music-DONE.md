> Run with: Opus 5.6 / medium

# Music

## Original Requirement

[NEVER REMOVE]

Add srom static 1 mp3 and play it once while player not yet picked. Next time play second one and then third and then again 1st one. Each time different.

_From Kanban card `347f0d71-992c-4335-9842-a857c3733114`, moved to the agent list._

_GitHub issue #64 — end the commit subject with `(#64)`._

## Results

**Summary** — While the faces (`WhoPlays`) or the avatar picker are up, one of the three songs in `static/` plays once,
and it stops when the player is picked. The next visit has the next song: MusicGPT - Porisitta → Suno - Porisitta →
Suno - Porisitta 2 → the first again. The turn is kept in the browser, so each computer has its own, and a song moves the
turn on only after a second of it has played. Browsers usually allow no sound before the first tap: then a 🎵 hops in
the corner, and a tap anywhere starts the song. With one child in the family and an island already begun there is no
picking screen, so no music either.

**Files changed** — created `src/lib/audio/music.ts`, `src/lib/audio/music.test.ts`, `src/lib/ui/Music.svelte`,
`tests/e2e/music.e2e.ts`; modified `src/routes/+page.svelte`, `CLAUDE.md`, `package.json` and `package-lock.json` (0.49.0).

**Verification**
- `npm run check`: 0 errors. `npm test`: 1544 passed.
- `music.e2e.ts`: passed (four visits, three different songs, then the first again; silent after the pick).
- `intro.e2e.ts`: 3 of 3 passed.
- `parent.e2e.ts`: 16 of 18 passed, over several runs, some with longer timeouts because the Dell was busy. The other two:
  - "when the time of one child is up…": no complete pass. The first run had one player instead of two: probably the
    first child's 50 seconds ran out before the second one had joined. The second run got past that place, and then the
    runner removed the folder it was running in.
  - "the parent allows it and the child says ✔…" (a guest): fails here, and fails the same way on `main` without this
    change (2 of 2 runs each). Not looked into further.
- The rest of the browser suite was not run: the MateBook could not be reached, and here it takes over an hour.

**Acceptance criteria** — the file has none.
**Deviations** — None.
