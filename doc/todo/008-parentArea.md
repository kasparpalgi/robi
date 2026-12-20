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
