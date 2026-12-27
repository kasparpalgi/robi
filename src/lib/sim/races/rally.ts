import type { Vec3 } from '#lib/shared/save.ts';
import { cellIn, laneBox } from '../course.ts';
import { cellOf, findPath } from '../path.ts';
import { playerOf } from '../players.ts';
import { follow } from '../robots/walk.ts';
import { hypot } from '../hypot.ts';
import { AIR, buildingBlock, type GameEvent, type World } from '../world.ts';
import type { Race } from '../race.ts';
import { HOME, ROADS, isIn, type Patch } from './roads.ts';
import { writeDown } from './run.ts';
import type { Point, RaceGame } from './types.ts';

// "Kes jõuab enne finišisse?" Driving: rally cars go along a road (roads.ts) through every gate to the far end, and back again.
// The middle of the road always leads there. Who steers does better: round the soft ground, and over the arrows that give a push.

const CANDY = 3;
const [RED, WHITE] = [0, 10];
const SPEED = 7; // blocks a second
const PUSH = { pace: 1.45, ticks: 24 };
const HUMP = { up: 11, high: 1.8, far: 4.8 }; // the jump off it: how fast up, how high, and how far
const REACH = 1; // blocks to the row of a gate
const CONE = { reach: 0.85, ticks: 100 }; // how near a car touches one, and when it stands again
const HORN = 12; // ticks from one 📯 to the next

type Trick = Extract<GameEvent, { t: 'raceTrick' }>['trick'];
export const roadOf = (race: Race) => ROADS[race.road];

/** How far off the middle of its road a runner is, and which row it is in. */
function spotOf(race: Race, lane: number, pos: Point): [number, number] {
	const [x, , z] = cellIn(race, lane, 0, 0);
	return [pos[0] - x, pos[2] - z];
}
/** Is a runner on one of these, with its wheels on the ground? */
const on = (patches: readonly Patch[], race: Race, lane: number, pos: Point) =>
	pos[1] < race.at[1] + 0.2 && patches.some((p) => isIn(p, ...spotOf(race, lane, pos)));
/** Is it in the mud, in the sand or on the ice? */
export const isSoft = (race: Race, lane: number, pos: Point) =>
	on(roadOf(race).soft.at, race, lane, pos);
const gateOf = (race: Race, lane: number) => {
	const { gates } = roadOf(race);
	return gates[race.sides[lane].done % gates.length];
};
/** How high a car that nobody steers flies off the hump: `way` is the one it goes, 1 or -1. */
export function flight(race: Race, dz: number, way: number) {
	const past = (dz - roadOf(race).hump) * way;
	return past > 0 && past < HUMP.far ? HUMP.high * (1 - ((past / HUMP.far) * 2 - 1) ** 2) : 0;
}

/** The cones that a car touches fly, and stand there again after a while. */
function touchCones(race: Race, lane: number, pos: Point, tell: (cone: number) => void) {
	const [off, dz] = spotOf(race, lane, pos);
	for (const [i, [at, row]] of roadOf(race).cones.entries()) {
		const key = `${lane}.${i}`;
		if (race.wait < (race.cones[key] ?? 0) || pos[1] > race.at[1] + 0.6) continue;
		if (hypot(off - at - 0.5, dz - row - 0.5) > CONE.reach) continue;
		race.cones[key] = race.wait + CONE.ticks;
		tell(i);
	}
}

export const rally: RaceGame = {
	rival: 'kopp',
	lines: 'kopp.rally',
	car: SPEED,
	lane: 8,
	depth: 50,
	start: HOME + 0.5,
	top: 0,
	partAt: (off, dz, _, { road }) =>
		ROADS[road].walls.some((w) => isIn(w, off, dz))
			? buildingBlock(off % 2 ? RED : WHITE, CANDY)
			: AIR,
	pace(race, lane, pos) {
		const { push = 0 } = race.sides[lane];
		return SPEED * (push > 0 ? PUSH.pace : isSoft(race, lane, pos) ? roadOf(race).soft.pace : 1);
	},
	/** On ice a car goes on the way it went, and turns only a little. */
	slide(race, lane, pos, to) {
		const side = race.sides[lane];
		const { grip } = roadOf(race).soft;
		if (grip === 1 || !isSoft(race, lane, pos)) return (side.goes = to);
		const [x, z] = side.goes ?? to;
		return (side.goes = [x + (to[0] - x) * grip, z + (to[1] - z) * grip]);
	},
	/** The soft ground, the arrows, the hump, the cones and the horn. A friend's car meets the first three on its own computer. */
	tick(world, race) {
		const runner = playerOf(world, race.by);
		const { soft, arrows, hump } = roadOf(race);
		writeDown(race, runner.pos);
		for (const [lane, side] of race.sides.entries()) {
			const tell = (trick: Trick, cone?: number) =>
				world.events.push({ t: 'raceTrick', lane, trick, cone });
			const body = side.who === 'child' ? runner : world.robots.find((r) => r.id === side.who);
			touchCones(race, lane, (body ?? race.friend!).pos, (cone) => tell('cone', cone));
			if (!body) continue;
			if (side.push) side.push--;
			if (on(arrows, race, lane, body.pos)) {
				if (!side.push) tell('push');
				side.push = PUSH.ticks;
			}
			const wet = isSoft(race, lane, body.pos);
			if (wet && !side.wet) tell(soft.is);
			side.wet = wet;
			const top = Math.abs(body.pos[2] - race.at[2] - hump) < 0.5;
			if (body !== runner) {
				if (top && !side.high) tell('jump');
				side.high = top;
				continue;
			}
			if (top && runner.onGround && (runner.path.length || runner.steer.x || runner.steer.z)) {
				runner.vy = HUMP.up;
				runner.onGround = false;
				tell('jump');
			}
			if (side.horn) side.horn--;
			else if (runner.steer.jump) (tell('horn'), (side.horn = HORN)); // a car cannot jump: it honks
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
		const way = Math.sign(robot.pos[2] - at[2]);
		robot.pos[1] = ground + flight(race, robot.pos[2] - race.at[2], way);
	},
	flag: (race, lane): Vec3 => cellIn(race, lane, 2, HOME + 1)
};
