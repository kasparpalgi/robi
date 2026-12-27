import type { Run } from '#lib/shared/garage.ts';
import type { Race } from '../race.ts';

// The child's own best run (shared/garage.ts): it is written down while the car drives, and drives along the next time.

const EVERY = 4; // ticks

/** Once a tick of the race: where the child's car is. */
export function writeDown(race: Race, pos: readonly number[]) {
	if (race.wait % EVERY) return;
	const tenths = (i: 0 | 2) => Math.max(0, Math.round((pos[i] - race.at[i]) * 10));
	race.run.push(tenths(0), tenths(2));
}

/** Where the car of a run was after so many ticks, from the corner of the course, and which way it went. Null: it is over. */
export function placeIn(run: Run, ticks: number): { x: number; z: number; way: number } | null {
	const at = ticks / EVERY;
	const i = Math.floor(at);
	if (2 * i + 3 >= run.length) return null;
	const [x, z, nx, nz] = run.slice(2 * i, 2 * i + 4).map((v) => v / 10);
	const k = at - i;
	return { x: x + (nx - x) * k, z: z + (nz - z) * k, way: Math.sign(nz - z) };
}
