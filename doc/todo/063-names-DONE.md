> Run with: Opus 5.6 / medium
> Machine: dell

# Names

## Original Requirement

[NEVER REMOVE]

Into login and maybe also somewhere in the game something cool add the first bluehead rounded ears name ROBI and the second yellow head longer rabbit ears ISSI (that's me).

_From Kanban card `ae3ce59b-dcd5-443d-9e95-57f567fe7f9e`, moved to the agent list._

_GitHub issue #63 — end the commit subject with `(#63)`._

## Results

**Summary** — A player can have a name now.

1. **`/vanem`**: a "Nimi" field for each player (up to 12 letters, digits, spaces or hyphens; empty takes the name away). Asked for by the parent during the run: names are not in the code, so any player can be named or renamed.
2. **Login** ("Who plays?"): the name in big letters in the player's own colour under the face. The letters hop one after another.
3. **In the game**: the name floats over the avatar's head, always towards the camera, and every four seconds a wave runs through its letters. On a shared island each child sees the other one's name too.

A guest's page is told no names, and they are not in the island's save or sent to the AI. The page knows a child by the face, so a guest who picks exactly a child's look and colour would carry that child's name on the family's screens.

ROBI (blue, round ears) and ISSI (yellow, rabbit ears) are data on Karel, in `data/profiles.json`: set there after this version is live.

**Files changed**

- Created: `src/lib/names.ts`, `src/lib/names.test.ts`, `src/lib/render/nameTag.ts`
- Modified: `shared/profile.ts`, `session.ts`, `render/avatar.ts`, `ui/WhoPlays.svelte`, `routes/vanem/ChildPanel.svelte`, `routes/vanem/+page.server.ts`, `routes/api/play/+server.ts`, `tests/e2e/parent.e2e.ts`, `CLAUDE.md`, `doc/plan/01`, `05` and `10`. Version 0.48.0
- Deleted: none

**Verification**

- `npm run check`: 0 errors, 0 warnings. Prettier: clean
- Unit tests: 1541 of 1541
- Browser tests on graphics cards (MateBook and Mac): 112 of 113. The other one (`building.e2e.ts`, "all 12 colours") missed with the eraser once, then passed 6 of 6
- After a last change to the outline of the letters: the unit tests and the test of the names again, all passed
- Pictures of the login, the island and `/vanem` were looked at. Pictures a second on Karel were not measured

**Deviations** — The name field at `/vanem` was added on request. Leftovers cleaned up, also on request: a two-day-old test server that held port 4173, and old test folders on the Dell and the MateBook.
