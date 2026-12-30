import type { Car, RoadKind, Run } from '#lib/shared/garage.ts';
import type { RaceKind, RobotId, Vec3 } from '#lib/shared/save.ts';
import { islandNow, putBack, stand, type Before } from './aside.ts';
import { LEVELS, learn, speedOf } from './challenge.ts';
import type { Command, Reason } from './commands.ts';
import { SIDE_COLORS, cellIn, findCourse, laneBox, layCourse, widthOf } from './course.ts';
import { mateOf, playerOf } from './players.ts';
import { spins } from './races/boat.ts';
import { GAMES } from './races/index.ts';
import { forTwo, playerIn, roleOf, runnerIn, type Point, type RaceGame } from './races/types.ts';
import { endRide } from './ride.ts';
import { drop } from './robots/orders.ts';
import { say } from './robots/speak.ts';
import { setObject, type Player, type World } from './world.ts';

// "Kes jõuab enne?": the child races against a robot, the one beside it, or a friend on another computer, each in a lane of its own. What they do there is in
// races/. Only the race can be lost: the rest of the island waits meanwhile, and afterwards everything is
// exactly as it was before (`before`).
// Against a friend, each computer runs this with its own player in lane 0. The friend's place and what it has taken
// and brought come over the network (`friendAt`), and the server says who won (server/together.ts).

const SECOND = 20; // ticks
const COUNT = 3 * SECOND;
const ADMIRE = 6 * SECOND; // the course stays this long after the end
const HALF = 0.3; // of the avatar's width

export interface Side {
	who: 'child' | 'mate' | 'friend' | RobotId; // `mate`: the second one at this computer (lib/pair.ts)
	has: boolean; // something in hand
	done: number; // how much of the goal it has: blocks in its tower, carrots, gold
	goal: number; // this much wins
	gate: number; // ticks until its gates change, where there are any
	rest: number; // ticks until a robot goes on
	bump: number; // ticks until its boat can be bumped again (races/boat.ts)
	swim: number; // how fast Jassu swims, in blocks a second
	push?: number; // ticks that its car goes faster yet (races/rally.ts), and whether it is on soft ground or on the hump
	wet?: boolean;
	high?: boolean;
	goes?: [number, number]; // which way it goes, for the ice
	horn?: number; // ticks until it honks again
}

/** A runner on another computer. The number of stars is its own, so a grown-up can have it harder than a child. */
export interface Runner {
	look: number;
	color: number;
	level: number;
	goal: number;
	car?: Car; // for the rally
}
export interface Friend extends Runner {
	pos: [number, number, number]; // feet
}

export interface Race {
	kind: RaceKind;
	game: RaceGame;
	by: string; // the player who runs in lane 0
	step: 'count' | 'run' | 'over';
	level: number;
	speed: number; // the robot's, in blocks a second
	at: Vec3; // the corner of the course (course.ts)
	wait: number; // ticks in this step
	sides: Side[]; // one for each lane
	friend: Friend | null; // who runs in lane 1, when it is not a robot
	winner: number | null; // a lane
	dog?: { pos: [number, number, number]; lane: number; left: number }; // Jassu: whom he swims after, and for how many ticks yet
	// The rally's (races/rally.ts):
	road: RoadKind;
	cars: [Car, Car]; // of each lane
	cones: Record<string, number>; // which ones lie about (`lane.number`), and until which tick
	run: Run; // where the child's car has been
	before: Before; // the island without the race
}

/** The commands that work during a race, and only from those who run. The others would change the island. */
export const inRace = (race: Race, { t }: Command, by: string) =>
	t === 'bedtime' ||
	((t === 'walkTo' || t === 'steer') && roleOf(race, by) !== null) ||
	(by === race.by && ['startRace', 'friendAt', 'raceWon', 'leaveRace', 'startFind'].includes(t));

/** Kopp drives a yellow buggy, or a light blue one against somebody in yellow. */
const koppsCar = ({ color }: Car): Car => ({
	kind: 'buggy',
	color: SIDE_COLORS[color === SIDE_COLORS[1] ? 0 : 1]
});

export interface Against {
	friend?: Runner; // on another computer
	mate?: number; // the one beside this player, who needs so many
	goal?: number; // what this player needs then
	road?: RoadKind;
}

/** For the player `by`, against the robot or somebody else. */
export function startRace(
	world: World,
	by: string,
	kind: RaceKind,
	level: number,
	{ friend, mate, goal = LEVELS[kind]?.[level]?.goal, road = world.garage.road }: Against = {}
): Reason | null {
	if (world.intro) return 'notYet';
	if (!Object.hasOwn(GAMES, kind) || !LEVELS[kind][level]) return 'unknownRace';
	if (friend && !LEVELS[kind][friend.level]) return 'unknownRace';
	if (mate !== undefined && !world.players.has(mateOf(by))) return 'unknownPlayer';
	endRace(world);
	const p = playerOf(world, by);
	const runners = mate === undefined ? [p] : [p, playerOf(world, mateOf(by))];
	for (const one of runners) {
		endRide(one);
		stand(one);
	}
	const game = GAMES[kind];
	const { car } = world.garage;
	const side = (who: Side['who'], level: number, goal: number): Side => {
		const { gate = 1, swim = 0 } = LEVELS[kind][level];
		return { who, has: false, done: 0, goal, gate, rest: 0, bump: 0, swim };
	};
	const race: Race = {
		kind,
		game,
		by,
		step: 'count',
		level,
		speed: speedOf(world, kind, level),
		at: findCourse(world, { width: widthOf(game), depth: game.depth }, p.pos),
		wait: 0,
		sides: [
			side('child', level, goal),
			friend
				? side('friend', friend.level, friend.goal)
				: mate === undefined
					? side(game.rival, level, goal)
					: side('mate', level, mate)
		],
		friend: null,
		winner: null,
		road,
		cars: [
			car,
			friend?.car ?? (mate === undefined ? koppsCar(car) : { ...koppsCar(car), kind: car.kind })
		],
		cones: {},
		run: [],
		before: islandNow(world)
	};
	const startOf = (lane: number): Player['pos'] => {
		const [x, y, z] = cellIn(race, lane, 0, 0);
		return [x + 0.5, y, z + game.start];
	};
	if (friend) race.friend = { ...friend, pos: startOf(1) };
	world.race = race;
	layCourse(world, race);
	for (const [lane, one] of runners.entries()) {
		one.seat = null; // the car waits: `before` has it
		one.pos = startOf(lane);
	}
	const [x, y, z] = race.at;
	const width = widthOf(game);
	const corners = [width / 2, 0.5, width - 0.5]; // and the middle of the wall at the far end: the others watch from there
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
	const { before } = world.race;
	world.race = null;
	putBack(world, before);
}

/** Once a tick, before the runners walk. */
export function tickRace(world: World) {
	const race = world.race!;
	if (race.step === 'count') {
		if (race.wait % SECOND === 0)
			world.events.push({ t: 'raceCount', left: (COUNT - race.wait) / SECOND });
		for (const lane of race.sides.keys()) {
			const runner = playerIn(world, race, lane);
			if (runner) stand(runner);
		}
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
		if (side.who === 'friend') continue; // it runs on its own computer
		const robot = world.robots.find((r) => r.id === side.who);
		if (robot && !spins(side)) {
			robot.activity = side.rest > 0 ? 'working' : 'walking';
			if (side.rest-- <= 0) game.drive(world, race, lane, robot, race.speed / SECOND);
		}
		const { done } = side;
		if (done >= side.goal || !game.reach(world, race, lane, runnerIn(world, race, lane).pos))
			continue;
		side.rest = LEVELS[race.kind][race.level].rest;
		world.events.push({ t: side.done > done ? 'racePlace' : 'racePick', lane });
		if (side.done === side.goal && !race.friend) return finish(world, race, lane);
	}
}

/** Where the friend is (from the corner of its lane 0, as on its own computer), and what it has taken and brought so far. */
export function friendAt(world: World, at: Point, has: boolean, done: number) {
	const { race } = world;
	if (!race?.friend || race.step !== 'run') return;
	const { game } = race;
	const [x, y, z] = race.at;
	race.friend.pos = [x + game.lane + at[0], y + at[1], z + at[2]];
	const side = race.sides[1];
	const steps = Math.min(2 * done + Number(has), 2 * side.goal);
	while (2 * side.done + Number(side.has) < steps)
		if (!game.reach(world, race, 1, game.goalOf(race, 1))) return;
}

/** The server has said who won against a friend. */
export function raceWon(world: World, lane: number) {
	const { race } = world;
	if (race?.friend && race.step !== 'over' && race.sides[lane]) finish(world, race, lane);
}

/** The walls of its lane hold a runner also when it jumps. Once a tick, after it has walked. */
export function keepInLane(world: World) {
	const { race } = world;
	if (!race) return;
	for (const lane of race.sides.keys()) {
		const p = playerIn(world, race, lane);
		if (!p) continue;
		const { min, max } = laneBox(race, lane);
		const keep = (i: 0 | 2) => Math.min(max[i] - HALF, Math.max(min[i] + HALF, p.pos[i]));
		p.pos = [keep(0), p.pos[1], keep(2)];
	}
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
	const robot = race.sides[1].who === game.rival;
	if (robot) {
		// Stars are for races against the robots.
		const { kind, level } = race;
		learn(world.challenge, kind, level, won);
		world.events.push({ t: 'raceOver', kind, level, won });
	}
	if (forTwo(race)) world.events.push({ t: 'pairOver', lane });
	const rival = world.robots.find((r) => r.id === game.rival);
	if (rival) {
		drop(rival);
		say(world, rival, `${game.lines}${robot ? (won ? 'Won' : 'Lost') : 'Cheer'}`);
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
	if (i >= 0) p.steer = { ...p.steer, jump: true }; // `before` may have the old one
	return path;
}
