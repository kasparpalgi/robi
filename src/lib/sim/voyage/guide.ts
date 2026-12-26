import type { Vec3 } from '#lib/shared/save.ts';
import { hypot } from '../hypot.ts';
import { cellOf, findPath } from '../path.ts';
import { nearestPlayer } from '../players.ts';
import { say } from '../robots/speak.ts';
import { follow } from '../robots/walk.ts';
import type { Robot, World } from '../world.ts';
import { DOORS, PLACES, SECRETS, type Secret } from './isle.ts';
import type { Voyage } from './voyage.ts';

// Piilu on the second island: it goes along with a child who looks round by itself, and after a while without a find, a block or a ride it
// runs ahead to the nearest secret place, waits for the child on the way, and stops where one can look in.

export interface Guide {
	to: Secret | null; // where it leads
	there: boolean;
}

const LET = 25 * 20; // ticks: so long the child looks by itself
const RUN = 4.5 / 20; // blocks a tick
const BESIDE = 2.5; // blocks from the child
const ROOM = 4; // from the middle of a secret place
const LEASH = 9; // it waits when the child is further behind than this

const apart = (a: readonly number[], b: readonly number[]) => hypot(a[0] - b[0], a[2] - b[2]);

export function guide(world: World, voyage: Voyage) {
	const piilu = world.robots.find((r) => r.id === 'piilu');
	if (!piilu) return;
	const { pos } = nearestPlayer(world, piilu.pos);
	const { guide } = voyage;
	if (guide.to && voyage.found.includes(guide.to)) voyage.guide = { to: null, there: false };
	else if (guide.to) {
		if (guide.there || apart(piilu.pos, pos) > LEASH) return stay(piilu);
		if (run(world, piilu, DOORS[guide.to], voyage.wait)) return;
		guide.there = true;
		say(world, piilu, 'sparkles');
	} else {
		const left = PLACES.filter((place) => !voyage.found.includes(place));
		if (left.length && voyage.wait > LET) {
			const far = (place: Secret) => apart(DOORS[place], pos);
			guide.to = left.reduce((a, b) => (far(b) < far(a) ? b : a));
			say(world, piilu, 'followMe');
		}
		const inside = PLACES.some((place) => apart(SECRETS[place], pos) < ROOM); // too small for two
		if (inside || apart(piilu.pos, pos) < BESIDE) stay(piilu);
		else run(world, piilu, cellOf(pos), voyage.wait);
	}
}

function stay(robot: Robot) {
	robot.path = [];
	robot.activity = 'idle';
}

/** A tick on the way to a cell. False when it is there, or as near as one can get. */
function run(world: World, robot: Robot, to: Vec3, now: number): boolean {
	const end = robot.path.at(-1);
	if (!end || (now % 10 === 0 && apart(end, to) > 2))
		robot.path = findPath(world, cellOf(robot.pos), to);
	robot.activity = robot.path.length ? 'walking' : 'idle';
	follow(robot, RUN);
	return robot.activity === 'walking';
}
