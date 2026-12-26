import type { Vec3 } from '#lib/shared/save.ts';
import { cellIn, laneBox } from '../course.ts';
import { cellOf, findPath } from '../path.ts';
import { playerOf } from '../players.ts';
import { follow } from '../robots/walk.ts';
import { AIR, buildingBlock, type World } from '../world.ts';
import type { Race } from '../race.ts';
import type { Point, RaceGame } from './types.ts';

// "Kes jõuab enne finišisse?" Driving: rally cars go along a forest road through every gate to the far end, and back again.
// The middle of the road always leads there. Who steers does better: round the mud, and over the arrows that give a push.

const CANDY = 3;
const [RED, WHITE] = [0, 10];
const SPEED = 7; // blocks a second
const FAR = 4;
export const HOME = 46;
/** The rows of the gates (from the far end) in one lap, there and back. The last one is the finish. */
export const GATES = [32, 18, FAR, 18, 32, HOME];
/** Walls of tyres: from and to, off the middle of the road, and the row. */
export const TYRES = [
	{ from: -3, to: -1, z: 41 },
	{ from: 1, to: 3, z: 37 }
];
/** What lies on the road: from and to off its middle, and its first and last row. */
export const MUD = { from: -1, to: 3, z: [24, 27], pace: 0.5 };
export const ARROWS = [
	{ from: -3, to: -2, z: [25, 26] },
	{ from: 2, to: 3, z: [33, 34] },
	{ from: -3, to: -2, z: [8, 9] }
];
const PUSH = { pace: 1.45, ticks: 24 };
/** The hump across the whole road, and the jump off it: how fast up, how high, and how far. */
export const HUMP = { z: 12.5, up: 11, high: 1.8, far: 4.8 };
const REACH = 1; // blocks to the row of a gate

const isTyre = (off: number, dz: number) =>
	TYRES.some((t) => t.z === dz && off >= t.from && off <= t.to);
/** Is a runner on something that lies on its road? */
function on(
	{ from, to, z }: { from: number; to: number; z: number[] },
	race: Race,
	lane: number,
	pos: Point
) {
	const [x, y, z0] = cellIn(race, lane, 0, 0);
	const [off, dz] = [pos[0] - x, pos[2] - z0];
	return pos[1] < y + 0.2 && off >= from && off < to + 1 && dz >= z[0] && dz < z[1] + 1;
}
const gateOf = (race: Race, lane: number) => GATES[race.sides[lane].done % GATES.length];

export const rally: RaceGame = {
	rival: 'kopp',
	lines: 'kopp.rally',
	car: SPEED,
	lane: 8,
	depth: 50,
	start: HOME + 0.5,
	top: 0,
	partAt: (off, dz) => (isTyre(off, dz) ? buildingBlock(off % 2 ? RED : WHITE, CANDY) : AIR),
	pace(race, lane, pos) {
		const { push = 0 } = race.sides[lane];
		return SPEED * (push > 0 ? PUSH.pace : on(MUD, race, lane, pos) ? MUD.pace : 1);
	},
	/** The mud, the arrows and the hump. A friend's car meets them on its own computer. */
	tick(world, race) {
		const runner = playerOf(world, race.by);
		for (const [lane, side] of race.sides.entries()) {
			const body = side.who === 'child' ? runner : world.robots.find((r) => r.id === side.who);
			if (!body) continue;
			const tell = (trick: 'push' | 'mud' | 'jump') =>
				world.events.push({ t: 'raceTrick', lane, trick });
			if (side.push) side.push--;
			if (ARROWS.some((a) => on(a, race, lane, body.pos))) {
				if (!side.push) tell('push');
				side.push = PUSH.ticks;
			}
			const wet = on(MUD, race, lane, body.pos);
			if (wet && !side.wet) tell('mud');
			side.wet = wet;
			const top = Math.abs(body.pos[2] - race.at[2] - HUMP.z) < 0.5;
			if (body !== runner) {
				if (top && !side.high) tell('jump');
				side.high = top;
			} else if (
				top &&
				runner.onGround &&
				(runner.path.length || runner.steer.x || runner.steer.z)
			) {
				runner.vy = HUMP.up;
				runner.onGround = false;
				tell('jump');
			}
		}
	},
	goalOf(race, lane) {
		const [x, y, z] = cellIn(race, lane, 0, gateOf(race, lane));
		return [x + 0.5, y + 0.5, z + 0.5];
	},
	reach(_, race, lane, pos) {
		if (Math.abs(pos[2] - rally.goalOf(race, lane)[2]) > REACH) return false; // a gate is as wide as the road
		race.sides[lane].done++;
		return true;
	},
	drive(world, race, lane, robot, step) {
		const to = cellIn(race, lane, 0, gateOf(race, lane));
		const ground = race.at[1];
		const at = robot.pos;
		robot.pos = [at[0], ground, at[2]];
		if (robot.goal?.join() !== to.join()) {
			robot.goal = to;
			robot.path = findPath(world, cellOf(robot.pos), to, laneBox(race, lane));
		}
		follow(robot, (step * rally.pace!(race, lane, robot.pos)) / SPEED);
		const past = (robot.pos[2] - race.at[2] - HUMP.z) * Math.sign(robot.pos[2] - at[2]);
		if (past > 0 && past < HUMP.far)
			robot.pos[1] = ground + HUMP.high * (1 - ((past / HUMP.far) * 2 - 1) ** 2);
	},
	flag: (race, lane): Vec3 => cellIn(race, lane, 2, HOME + 1)
};
