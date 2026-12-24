import type { Vec3 } from '#lib/shared/save.ts';
import { SIDE_COLORS, cellIn, laneBox, widthOf } from '../course.ts';
import { cellOf, findPath } from '../path.ts';
import { playerOf } from '../players.ts';
import { follow } from '../robots/walk.ts';
import { ROCK, SAND, WATER, buildingBlock, setBlock, setObject, type World } from '../world.ts';
import type { Race } from '../race.ts';
import { near, type Point, type RaceGame } from './types.ts';

// "Kes toob enne kastid üle mere?" Steering and dodging: speedboats fetch crates from the island at the far end.
// In the sea are rocks to go round, a log that drifts from side to side, and Jassu the Rottweiler, who wants to play.
// He is the hardest: he swims after the boat in one lane, then after the one in the other.

const FAR = 2; // z of each shore, from the far end
const HOME = 15;
const REACH = 1.6; // blocks to the shore
const ROCKS: [number, number][] = [
	[0, 5],
	[1, 5],
	[-1, 12],
	[0, 12]
];
const LOG = { z: 10.5, drift: 1.4, ticks: 50 }; // how far from the middle it goes, and for how long one way
const JASSU = { from: 6.5, to: 9.5, stays: 70, reach: 0.95 }; // the rows he swims in, and ticks in one lane
const SPIN = { log: 8, jassu: 28 }; // ticks that a boat spins after a bump
const SAFE = 40; // ticks after that, when nothing bumps it
const [WOOD, CANDY] = [0, 3];
const [RED, WHITE] = [0, 10];

/** The boat turns round and round, and goes nowhere. */
export const spins = ({ bump }: Race['sides'][number]) => bump > SAFE;

/** The middle of the log in a lane. It is always the same way at the same time. */
export function logAt(race: Race, lane: number): Point {
	const t = (race.wait / LOG.ticks) % 2;
	const [x, y, z] = cellIn(race, lane, 0, 0);
	return [x + 0.5 + LOG.drift * (2 * Math.abs(t - 1) - 1), y, z + LOG.z];
}

/** Where the runner of a lane is. */
const boatAt = (world: World, race: Race, lane: number): Point => {
	const { who } = race.sides[lane];
	if (who === 'friend') return race.friend!.pos;
	return (world.robots.find((r) => r.id === who) ?? playerOf(world, race.by)).pos;
};

/** Jassu swims after the boat in his lane, as far as his rows go. */
function swim(world: World, race: Race) {
	const dog = (race.dog ??= {
		pos: [race.at[0] + widthOf(race.game) / 2, race.at[1], race.at[2] + JASSU.from],
		lane: 1,
		left: JASSU.stays
	});
	const there = Number(dog.pos[0] > race.at[0] + widthOf(race.game) / 2) === dog.lane; // not on the way
	if (there && dog.left-- <= 0) [dog.lane, dog.left] = [1 - dog.lane, JASSU.stays];
	const [bx, , bz] = boatAt(world, race, dog.lane);
	const [x, y, z] = dog.pos;
	const row = Math.min(race.at[2] + JASSU.to, Math.max(race.at[2] + JASSU.from, bz));
	const step = race.sides[0].swim / 20;
	const go = (from: number, to: number) => from + Math.min(step, Math.max(-step, to - from));
	dog.pos = [go(x, bx), y, go(z, row)];
}

export const boat: RaceGame = {
	rival: 'piilu',
	lines: 'piilu.boat',
	boat: 5.5,
	lane: 6,
	depth: 18,
	start: 13.5,
	top: 0,
	partAt: (off, dz) =>
		dz <= FAR || dz >= HOME ? SAND : ROCKS.some(([o, z]) => o === off && z === dz) ? ROCK : WATER,
	furnish(world, race) {
		const [x0, y, z0] = race.at;
		const { lane: wide, depth } = boat;
		for (let dz = 0; dz < depth; dz++)
			for (let dx = 0; dx < widthOf(boat); dx++) {
				const shore = dz <= FAR || dz >= HOME;
				const [x, z] = [x0 + dx, z0 + dz];
				setBlock(world, [x, y - 1, z], SAND); // the sea floor
				if (shore) setBlock(world, [x, y, z], SAND);
				else if (dx % wide === 0)
					setBlock(world, [x, y, z], buildingBlock(dz % 2 ? RED : WHITE, CANDY)); // buoys
			}
		for (const lane of race.sides.keys()) {
			for (const [off, dz] of [ROCKS[1], ROCKS[2]]) {
				const [x, , z] = cellIn(race, lane, off, dz);
				setBlock(world, [x, y + 1, z], ROCK); // one of each two is higher
			}
			for (const off of [-1, 0, 1]) {
				const [x, , z] = cellIn(race, lane, off, FAR);
				setBlock(world, [x, y + 1, z], buildingBlock(SIDE_COLORS[lane], WOOD)); // the crates
			}
			const id = `race-tree-${lane}`;
			const [x, , z] = cellIn(race, lane, 2, 1);
			const at: Vec3 = [x, y + 1, z];
			setObject(world, id, { id, defId: 'tree', at, rot: 0, size: 'M', colors: [] });
		}
	},
	/** The log and Jassu bump into the boats. */
	tick(world, race) {
		swim(world, race);
		for (const [lane, side] of race.sides.entries()) {
			if (side.bump > 0) side.bump--;
			if (side.bump || side.who === 'friend') continue; // a friend's boat is bumped on its own computer
			const pos = boatAt(world, race, lane);
			const log = logAt(race, lane);
			const byDog = near(pos, race.dog!.pos, JASSU.reach);
			if (!byDog && (Math.abs(pos[0] - log[0]) > 1.1 || Math.abs(pos[2] - log[2]) > 0.7)) continue;
			const by = byDog ? 'jassu' : 'log';
			side.bump = SPIN[by] + SAFE;
			if (byDog) race.dog!.left = 0; // he has played: off to the other one
			world.events.push({ t: 'raceBump', lane, by });
		}
	},
	goalOf(race, lane) {
		const [x, y, z] = cellIn(race, lane, 0, race.sides[lane].has ? HOME : FAR);
		return [x + 0.5, y + 1, z + 0.5];
	},
	reach(world, race, lane, pos) {
		const side = race.sides[lane];
		if (!near(pos, [pos[0], 0, boat.goalOf(race, lane)[2]], REACH)) return false; // a shore is as wide as the lane
		if (side.has) {
			const [x, y, z] = cellIn(race, lane, (side.done % 3) - 1, HOME);
			const crate = buildingBlock(SIDE_COLORS[lane], WOOD);
			setBlock(world, [x, y + 1 + Math.floor(side.done++ / 3), z], crate);
		}
		side.has = !side.has;
		return true;
	},
	drive(world, race, lane, robot, step) {
		const to = cellIn(race, lane, 0, race.sides[lane].has ? HOME - 1 : FAR + 1);
		if (robot.goal?.join() !== to.join()) {
			robot.goal = to;
			robot.path = findPath(world, cellOf(robot.pos), to, laneBox(race, lane));
		}
		follow(robot, step);
	},
	flag: (race, lane) => {
		const [x, y, z] = cellIn(race, lane, 0, HOME + 1);
		return [x, y + 1, z];
	}
};
