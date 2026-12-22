import type { RaceKind, RobotId, Vec3 } from '#lib/shared/save.ts';
import { LEVELS, learn, speedOf } from './challenge.ts';
import type { Command, Reason } from './commands.ts';
import { cellIn, findCourse, laneBox, layCourse, widthOf } from './course.ts';
import { GAMES } from './races/index.ts';
import type { RaceGame } from './races/types.ts';
import { endRide } from './ride.ts';
import { drop } from './robots/orders.ts';
import { say } from './robots/speak.ts';
import { SIZE, setBlock, setObject, type Player, type World } from './world.ts';

// "Kes jõuab enne?": the child races against a robot, each in a lane of its own. What they do there is in
// races/. Only the race can be lost: the rest of the island waits meanwhile, and afterwards everything is
// exactly as it was before (`before`).

const SECOND = 20; // ticks
const COUNT = 3 * SECOND;
const ADMIRE = 6 * SECOND; // the course stays this long after the end
const HALF = 0.3; // of the avatar's width

export interface Side {
	who: 'child' | RobotId;
	has: boolean; // something in hand
	done: number; // how much of the goal it has: blocks in its tower, carrots, gold
	rest: number; // ticks until a robot goes on
}

export interface Race {
	kind: RaceKind;
	game: RaceGame;
	step: 'count' | 'run' | 'over';
	level: number;
	goal: number; // this much wins
	gate: number; // ticks until the gates change, where there are any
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

export function startRace(world: World, kind: RaceKind, level: number): Reason | null {
	if (world.intro) return 'notYet';
	if (!Object.hasOwn(GAMES, kind) || !LEVELS[kind][level]) return 'unknownRace';
	endRace(world);
	const p = world.player;
	endRide(p);
	stand(p);
	const game = GAMES[kind];
	const { goal, gate = 1 } = LEVELS[kind][level];
	const race: Race = {
		kind,
		game,
		step: 'count',
		level,
		goal,
		gate,
		speed: speedOf(world, kind, level),
		at: findCourse(world, game),
		wait: 0,
		sides: (['child', game.rival] as const).map((who) => ({ who, has: false, done: 0, rest: 0 })),
		winner: null,
		before: {
			blocks: world.blocks.slice(),
			objects: new Map(world.objects),
			player: { ...p },
			robots: world.robots.map((r) => ({ ...r }))
		}
	};
	world.race = race;
	layCourse(world, race);
	const startOf = (lane: number): Player['pos'] => {
		const [x, y, z] = cellIn(race, lane, 0, 0);
		return [x + 0.5, y, z + game.start];
	};
	p.pos = startOf(0);
	const [x, y, z] = race.at;
	const corners = [0.5, widthOf(game) - 0.5]; // of the wall at the far end: the others watch from there
	for (const r of world.robots) {
		drop(r);
		const lane = race.sides.findIndex((s) => s.who === r.id);
		r.pos = lane < 0 ? [x + corners.pop()!, y + 1, z + 0.5] : startOf(lane);
		if (lane < 0) r.aim = [x + game.lane, y, z + (game.depth >> 1)];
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
		race.wait = 0;
	}
	if (race.step === 'over') {
		if (++race.wait >= ADMIRE) endRace(world);
		return;
	}
	const { game } = race;
	game.tick?.(world, race);
	race.wait++;
	for (const [lane, side] of race.sides.entries()) {
		const robot = world.robots.find((r) => r.id === side.who);
		if (robot) {
			robot.activity = side.rest > 0 ? 'working' : 'walking';
			if (side.rest-- <= 0) game.drive(world, race, lane, robot, race.speed / SECOND);
		}
		const { done } = side;
		if (!game.reach(world, race, lane, robot?.pos ?? world.player.pos)) continue;
		side.rest = LEVELS[race.kind][race.level].rest;
		world.events.push({ t: side.done > done ? 'racePlace' : 'racePick', lane });
		if (side.done === race.goal) return finish(world, race, lane);
	}
}

/** The walls of its lane hold the avatar also when it jumps. Once a tick, after it has walked. */
export function keepInLane({ race, player }: World) {
	if (!race) return;
	const { min, max } = laneBox(race, 0);
	const keep = (i: 0 | 2) => Math.min(max[i] - HALF, Math.max(min[i] + HALF, player.pos[i]));
	player.pos = [keep(0), player.pos[1], keep(2)];
}

function finish(world: World, race: Race, lane: number) {
	race.step = 'over';
	race.wait = 0;
	race.winner = lane;
	const { game } = race;
	setObject(world, 'race-flag', {
		id: 'race-flag',
		defId: 'flag',
		at: game.flag(race, lane),
		rot: 0,
		size: 'M',
		colors: []
	});
	const won = race.sides[lane].who === 'child';
	learn(world, race.kind, race.level, won);
	const rival = world.robots.find((r) => r.id === game.rival);
	if (rival) {
		drop(rival);
		say(world, rival, won ? 'raceWon' : 'raceLost');
	}
}

/** What the runner in a lane goes to next. */
export const goalOf = (race: Race, lane: number) => race.game.goalOf(race, lane);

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
