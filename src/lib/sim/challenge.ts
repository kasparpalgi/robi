import { RaceKind, type Challenge } from '#lib/shared/save.ts';
import type { World } from './world.ts';

// How hard the races (race.ts) are. The parent chooses the stars at /vanem. Within them a race gets
// easier by itself for a child who keeps losing it, and nobody says so. How it has gone is the child's own (shared/profile.ts).

interface Level {
	goal: number; // blocks in the tower, carrots to pick, gold or crates to bring, gates to drive through
	speed: number; // the robot's, in blocks a second. The child runs 4
	rest: number; // how many ticks the robot rests each time it has taken or brought something
	gate?: number; // ticks until the gates change
	swim?: number; // how fast Jassu swims, in blocks a second
}
/** For each number of stars. */
export const LEVELS: Record<RaceKind, readonly [Level, Level, Level]> = {
	tower: [
		{ goal: 4, speed: 1.2, rest: 20 },
		{ goal: 6, speed: 2.2, rest: 10 },
		{ goal: 8, speed: 3.4, rest: 2 }
	],
	carrots: [
		{ goal: 5, speed: 0.8, rest: 50 },
		{ goal: 7, speed: 1.7, rest: 16 },
		{ goal: 10, speed: 3.1, rest: 2 }
	],
	chest: [
		{ goal: 2, speed: 1, rest: 40, gate: 60 },
		{ goal: 3, speed: 1.6, rest: 10, gate: 45 },
		{ goal: 5, speed: 2.6, rest: 2, gate: 30 }
	],
	boat: [
		{ goal: 2, speed: 1.4, rest: 40, swim: 1 },
		{ goal: 3, speed: 3.1, rest: 10, swim: 1.8 },
		{ goal: 5, speed: 4.2, rest: 2, swim: 2.6 }
	],
	// Six gates are a lap.
	rally: [
		{ goal: 6, speed: 2.8, rest: 20 },
		{ goal: 12, speed: 5.2, rest: 6 },
		{ goal: 18, speed: 6.6, rest: 2 }
	]
};
/** How fast the robots run in tag (tag/), for each number of stars: a little slower than the child, who runs 4. */
const TAG = [2.2, 2.9, 3.5];
/** From this many losses in a row on, each loss makes the robot this much slower. A win takes one step back. */
const PATIENCE = 2;
const SLOWER = 0.85;

/** The robot's speed for this child, in blocks a second. */
export const speedOf = ({ challenge }: World, kind: RaceKind, level: number) =>
	LEVELS[kind][level].speed * SLOWER ** challenge[kind].ease[level];

/** And in tag. The page of the one who begins it works it out, and the command `startTag` takes it to the others. */
export const tagPace = ({ challenge }: World, level: number) =>
	TAG[level] * SLOWER ** challenge.tag.ease[level];

/** All the stars won in the races: they open cars (shared/garage.ts). */
export const starsIn = (challenge: Challenge) =>
	RaceKind.options.reduce((sum, kind) => sum + challenge[kind].won, 0);

/** A race has ended, or a round of tag. One that was left does not count. */
export function learn(challenge: Challenge, kind: keyof Challenge, level: number, won: boolean) {
	const c = challenge[kind];
	if (won) {
		c.won = Math.max(c.won, level + 1);
		c.losses = 0;
		c.ease[level] = Math.max(0, c.ease[level] - 1);
	} else if (++c.losses >= PATIENCE) c.ease[level]++;
}
