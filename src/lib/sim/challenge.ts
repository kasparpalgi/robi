import type { World } from './world.ts';

// How hard the races (race.ts) are. The child chooses the stars. Within them the game gets easier by
// itself for a child who keeps losing, and nobody says so.

/** For each number of stars: blocks in the tower, Kopp's speed (the child runs 4 blocks a second),
 * and how many ticks Kopp rests each time it has taken or placed a block. */
export const LEVELS = [
	{ height: 4, speed: 1.2, rest: 20 },
	{ height: 6, speed: 2.2, rest: 10 },
	{ height: 8, speed: 3.4, rest: 2 }
];
/** From this many losses in a row on, each loss makes Kopp this much slower. A win takes one step back. */
const PATIENCE = 2;
const SLOWER = 0.85;

/** Each number of stars opens when the one before it is won. */
export const isOpen = ({ challenge }: World, level: number) =>
	LEVELS[level] !== undefined && level <= challenge.won;

/** Kopp's speed for this child, in blocks a second. */
export const speedOf = ({ challenge }: World, level: number) =>
	LEVELS[level].speed * SLOWER ** challenge.ease[level];

/** A race has ended. One that was left does not count. */
export function learn({ challenge: c }: World, level: number, won: boolean) {
	if (won) {
		c.won = Math.max(c.won, level + 1);
		c.losses = 0;
		c.ease[level] = Math.max(0, c.ease[level] - 1);
	} else if (++c.losses >= PATIENCE) c.ease[level]++;
}
