> Run with: Sonnet 5.5 / medium

# Parent area: PIN, session limits, world snapshots, autostart

## Original Requirement

Follow-up of #1. The full original request is in `doc/todo/001-robiAiGameAnd-DONE.md`, and the plan is in
`doc/plan/` (read `06-safety.md` › The parent area and `08-parent-and-costs.md`). This slice:

> Provide a separate parent settings area. … Parent setup must be completed separately before the child
> starts playing. … The child must never need to open a terminal, editor, developer console or configuration screen.

This task builds the parts that exist before AI. The AI settings and log are added in 014.

## Analysis

- Depends on: 007.
- Affected files: `src/routes/vanem/+page.svelte` (+ `+page.server.ts`), `src/lib/server/store/settings.ts`,
  `src/lib/shared/settings.ts`, `src/hooks.server.ts` (session cookie, CSP header), `scripts/robotisaar.service`.

## Implementation Plan

1. `Settings` from `05-data-models.md` (session, voice, calmMode, quality; the AI fields with defaults, unused yet).
2. `/vanem`: the first visit sets a 4–6 digit PIN (scrypt). Later visits ask for it, with 5 tries then a 5-minute lock.
   An HTTP-only session cookie, valid 1 hour. Plain Estonian UI.
3. Settings form: session minutes (default 15), daily total (default 60), "+5 min today", calm mode, quality.
4. Worlds: a list of snapshots → restore (with a confirmation), export JSON, new world.
5. In-game session timer (sim clock + `settings.session`): the sunset and end screen come in 013. Here, just enforce the limit
   with a plain "Aeg on läbi" (time is up) picture.
6. The way in from the game: a small gear, 3-second long-press → `/vanem`.
7. `hooks.server.ts`: a CSP (`default-src 'self'`, `connect-src 'self'`). The API routes under `/api/parent` require the cookie.
8. `scripts/robotisaar.service`: a systemd user unit, with a short README section on enabling it.
9. Write `doc/playtests/README.md` with the checklist from `doc/plan/07-roadmap.md`, and an empty `M1.md`: M1 ends here.

## Acceptance criteria

- [ ] `/vanem` can't be opened without the PIN. Five wrong tries lock it (e2e).
- [ ] Changing the session length to 1 minute ends play after 1 minute (e2e with a fast clock).
- [ ] Restoring yesterday's snapshot brings that world back (e2e).
- [ ] The response headers include the CSP. `/api/parent/*` without a cookie returns 401 (test).

## Verification

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run test:e2e`
- [ ] `/security-review` on the PIN and cookie code
- [ ] M1 playtest with the child (the parent fills in `doc/playtests/M1.md`)

_GitHub issue #8 — end the commit subject with `(#8)`._

## Results

**Summary** — The parent area `/vanem`: first visit sets a 4–6 digit PIN (scrypt), later visits ask for it; five wrong tries lock it for 5 minutes (in memory); an HTTP-only, SameSite=Strict cookie lasts 1 hour. Settings form (session minutes, daily total, calm mode, voice, quality), "+5 min täna", world list, JSON export, snapshot restore with a confirmation, new world, "play this world". `/api/play` tells the game which world to open and how many seconds are left, and takes play-time reports; the game counts visible time and shows a plain "Aeg on läbi" picture when time is up. A gear in the corner opens `/vanem` after a 3-second press. `/api/parent/*` returns 401 without the cookie (hooks). CSP is set from `csp` in `vite.config.ts`. Added `scripts/robotisaar.service` + `scripts/README.md`, and `doc/playtests/README.md` + `M1.md`.
**Files changed** — created: `src/lib/shared/settings.ts`, `src/lib/server/auth.ts`(+test), `src/lib/server/store/settings.ts`(+test), `src/hooks.server.ts`, `src/routes/vanem/*`, `src/routes/api/play/+server.ts`, `src/routes/api/parent/export/+server.ts`, `src/lib/play-clock.ts`, `src/lib/ui/{Gear,TimeUp}.svelte`, `tests/e2e/parent.e2e.ts`, `scripts/*`, `doc/playtests/*`. Modified: `src/routes/+page.svelte`, `src/lib/server/store/worlds.ts` (`ids()`), `vite.config.ts`, `playwright.config.ts` (shared data dir for tests), `package.json` (0.7.0).
**Verification** — `npm run check`: 0 errors. `npm test`: all pass. `npm run test:e2e`: all pass, including the 6 new parent tests. Own review of the PIN/cookie code done (scrypt + salt, timing-safe compare, `pinHash` never sent to the page, cookie httpOnly + strict). The M1 playtest with the child is for the parent to do in `doc/playtests/M1.md`.
**Acceptance criteria**
- [x] `/vanem` can't be opened without the PIN; five wrong tries lock it — e2e "five wrong PINs lock the parent area", unit "locks for 5 minutes".
- [x] 1-minute session ends play — e2e "a 1-minute session ends play after a minute" (`?clock=60`).
- [x] Restoring yesterday's snapshot brings that world back — e2e "restoring yesterday's snapshot…".
- [x] CSP header present, `/api/parent/*` without cookie is 401 — e2e "the security headers and the parent API".

**Deviations** — The CSP comes from SvelteKit's `csp` option (it adds the nonces for its inline script) rather than hand-written in `hooks.server.ts`. `csrf.trustedOrigins: ['*']`: adapter-node assumes https without `ORIGIN`, so every form post on the plain-http home network was refused; the Strict cookie protects the parent actions instead. Forms in `/vanem` are plain posts (no `use:enhance`, deprecated in this Svelte). The M1 playtest itself is not done (needs the child).
