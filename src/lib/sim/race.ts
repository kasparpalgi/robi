import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { LEVELS, isOpen, learn, speedOf } from './challenge.ts';
import type { Command } from './commands.ts';
import { SIDE_COLORS, STEP, START, findCourse, laneOf, layCourse } from './course.ts';
import { endRide } from './ride.ts';
import { drop } from './robots/orders.ts';
import { say } from './robots/speak.ts';
import {
	SIZE,
	buildingBlock,
	setBlock,
	setObject,
	type Player,
	type Robot,
	type World
} from './world.ts';

// "Kes jõuab enne?": the child and Kopp race to build a tower. Run to the pile, take a block, jump
// over the step and put the block on the tower. Only the race can be lost: the rest of the island
// waits meanwhile, and afterwards everything is exactly as it was before (`before`).
// Both sides follow the same rules, so a second child can take Kopp's place (#22).

const SECOND = 20; // ticks
const COUNT = 3 * SECOND;
const ADMIRE = 6 * SECOND; // the towers stay this long after the end
const REACH = 1.5; // blocks to the middle of the pile or the tower
const HOP = { reach: 1.5, height: 1.6 }; // Kopp's jump over the step
const CANDY = 3;

export interface Side {
	who: 'child' | RobotId;
	has: boolean; // a block in hand
	done: number; // blocks in its tower
	rest: number; // ticks until a robot goes on
}

export interface Race {
	step: 'count' | 'run' | 'over';
	level: number;
	height: number; // blocks in a finished tower
	speed: number; // the robot's, in blocks a second
	at: Vec3; // the corner of the course (course.ts)
	wait: number; // ticks in this step
	sides: Side[]; // one for each lane
	winner: number | null; // a lane
	before: Pick<World, 'blocks' | 'objects' | 'player' | 'robots'>; // the island without the race
}

/** The commands that work during a race. The others would change the island. */
export const inRace = ({ t }: Command) =>
	['walkTo', 'steer', 'startRace', 'leaveRace', 'bedtime'].includes(t);

export function startRace(world: World, level: number): 'notYet' | 'notOpen' | null {
	if (world.intro) return 'notYet';
	if (!isOpen(world, level)) return 'notOpen';
	endRace(world);
	const p = world.player;
	endRide(p);
	stand(p);
	const at = findCourse(world);
	world.challenge.level = level;
	world.race = {
		step: 'count',
		level,
		height: LEVELS[level].height,
		speed: speedOf(world, level),
		at,
		wait: 0,
		sides: (['child', 'kopp'] as const).map((who) => ({ who, has: false, done: 0, rest: 0 })),
		winner: null,
		before: {
			blocks: world.blocks.slice(),
			objects: new Map(world.objects),
			player: { ...p },
			robots: world.robots.map((r) => ({ ...r }))
		}
	};
	layCourse(world, at);
	p.pos = laneOf(at, 0).start;
	for (const r of world.robots) {
		drop(r);
		const lane = world.race.sides.findIndex((s) => s.who === r.id);
		const [x, y, z] = at;
		// The others watch from the corners of the wall at the far end.
		r.pos = lane < 0 ? [x + (r.id === 'tilk' ? 0.5 : 8.5), y + 1, z + 0.5] : laneOf(at, lane).start;
		if (lane < 0) r.aim = [x + 4, y, z + STEP];
	}
	return null;
}

/** The race is over, or the child leaves it: the island is as it was before. */
export function endRace(world: World) {
	if (!world.race) return;
	const { blocks, objects, player, robots } = world.race.before;
	world.race = null;
	const [sx, , sz] = SIZE;
	blocks.forEach((b, i) => {
		if (b === world.blocks[i]) return;
		setBlock(world, [i % sx, Math.floor(i / (sx * sz)), Math.floor(i / sx) % sz], b);
	});
	for (const id of new Set([...world.objects.keys(), ...objects.keys()]))
		if (world.objects.get(id) !== objects.get(id)) setObject(world, id, objects.get(id) ?? null);
	world.objects = objects; // in their old order
	Object.assign(world.player, player);
	world.robots.forEach((r, i) => Object.assign(r, robots[i]));
}

/** Once a tick, before the avatar walks. */
export function tickRace(world: World) {
	const race = world.race!;
	if (race.step === 'count') {
		if (race.wait % SECOND === 0)
			world.events.push({ t: 'raceCount', left: (COUNT - race.wait) / SECOND });
		stand(world.player);
		if (race.wait++ < COUNT) return;
		race.step = 'run';
	}
	if (race.step === 'over') {
		if (++race.wait >= ADMIRE) endRace(world);
		return;
	}
	for (const [lane, side] of race.sides.entries()) {
		const robot = world.robots.find((r) => r.id === side.who);
		if (robot) drive(race, side, robot);
		reach(world, race, lane, robot?.pos ?? world.player.pos);
		if (side.done === race.height) return finish(world, race, lane);
	}
}

/** Taking a block and placing one: by coming close enough, for a child and a robot alike. */
function reach(world: World, race: Race, lane: number, [x, , z]: readonly number[]) {
	const side = race.sides[lane];
	const spot = laneOf(race.at, lane);
	const near = ([, , sz]: Vec3, dx: number) => Math.hypot(dx, z - sz - 0.5) < REACH;
	const aside = Math.abs(x - spot.x);
	if (!side.has) {
		if (aside > REACH || !near(spot.pile, 0)) return; // the pile is as wide as the lane
		side.has = true;
		world.events.push({ t: 'racePick', lane });
	} else {
		if (!near(spot.tower, aside)) return;
		side.has = false;
		const [tx, ty, tz] = spot.tower;
		setBlock(world, [tx, ty + side.done++, tz], buildingBlock(SIDE_COLORS[lane], CANDY));
		world.events.push({ t: 'racePlace', lane });
	}
	side.rest = LEVELS[race.level].rest;
}

/** A robot runs the same way as the child: to the pile, over the step and to its tower. */
function drive(race: Race, side: Side, robot: Robot) {
	robot.activity = side.rest > 0 ? 'working' : 'walking';
	if (side.rest-- > 0) return;
	const [x, , z] = robot.pos;
	const to = z + ((side.has ? -1 : 1) * race.speed) / SECOND;
	const off = (to - race.at[2] - STEP - 0.5) / HOP.reach; // from the step, -1..1 while it jumps
	robot.pos = [x, race.at[1] + Math.max(0, HOP.height * (1 - off * off)), to];
}

function finish(world: World, race: Race, lane: number) {
	race.step = 'over';
	race.wait = 0;
	race.winner = lane;
	const [x, y, z] = laneOf(race.at, lane).tower;
	const flag = { defId: 'flag', at: [x, y + race.height, z] as Vec3, rot: 0, size: 'M' } as const;
	setObject(world, 'race-flag', { id: 'race-flag', ...flag, colors: [] });
	const won = race.sides[lane].who === 'child';
	learn(world, race.level, won);
	const kopp = world.robots.find((r) => r.id === 'kopp');
	if (kopp) {
		drop(kopp);
		say(world, kopp, won ? 'raceWon' : 'raceLost');
	}
}

/** What the runner in a lane goes to next: the pile, or the foot of its tower, where a tap always finds it. */
export function goalOf({ at, sides }: Race, lane: number): [number, number, number] {
	const { pile, tower } = laneOf(at, lane);
	const [x, y, z] = sides[lane].has ? tower : pile;
	return [x + 0.5, y + 0.5, z + 0.5];
}

/**
 * A tap in a race walks up to what is in the way, and a tap from beside it (or a step before it)
 * jumps over. So a child who only taps has to jump too.
 */
export function upToStep(p: Player, path: Vec3[]): Vec3[] {
	const i = path.findIndex(([, y]) => y > Math.floor(p.pos[1] + 1e-6));
	if (i > 1) return path.slice(0, i);
	if (i >= 0) p.steer.jump = true;
	return path;
}

/** The avatar stops where it is. */
function stand(p: Player) {
	p.path = [];
	p.target = null;
	p.steer = { x: 0, z: 0, jump: false };
}
