import type { Vec3 } from '#lib/shared/save.ts';
import { cellIn, laneBox } from '../course.ts';
import { cellOf, findPath } from '../path.ts';
import { follow } from '../robots/walk.ts';
import { AIR, DIRT, setBlock, setObject, type World } from '../world.ts';
import type { Race } from '../race.ts';
import { near, type RaceGame } from './types.ts';

// "Kes korjab enne porgandid ära?" Steering and aiming: a ripe bed comes up now here, now there, and
// the way to it goes round the hay. Coming close enough picks it, and then the next one is ripe.

const REACH = 2.25; // blocks to the middle of a bed: from anywhere in a cell beside it
/** The corners of the beds (two by two), from the middle of the lane, and the order they get ripe in. */
const BEDS: [number, number][] = [
	[-2, 1],
	[1, 1],
	[-1, 5],
	[-2, 9],
	[1, 9]
];
const ORDER = [1, 3, 2, 0, 4, 1, 2, 4, 0, 3];
const HAY: [number, number][] = [
	[0, 3],
	[-2, 4],
	[2, 4],
	[-2, 7],
	[0, 8],
	[2, 7]
];

const bedOf = (race: Race, lane: number): Vec3 =>
	cellIn(race, lane, ...BEDS[ORDER[race.sides[lane].done % ORDER.length]]);

function ripen(world: World, race: Race, lane: number) {
	const id = `race-bed-${lane}`;
	const at = bedOf(race, lane);
	setObject(world, id, {
		id,
		defId: 'carrots',
		at,
		rot: 0,
		size: 'M',
		colors: [],
		state: { stage: 3 }
	});
}

export const carrots: RaceGame = {
	rival: 'tilk',
	lines: 'tilk.race',
	lane: 6,
	depth: 12,
	start: 7.5,
	top: 0,
	partAt: () => AIR,
	furnish(world, race) {
		for (const lane of race.sides.keys()) {
			for (const [off, dz] of BEDS)
				for (const i of [0, 1, 2, 3]) {
					const [x, y, z] = cellIn(race, lane, off + (i % 2), dz + (i >> 1));
					setBlock(world, [x, y - 1, z], DIRT);
				}
			for (const [i, spot] of HAY.entries()) {
				const id = `race-hay-${lane}-${i}`;
				const at = cellIn(race, lane, ...spot);
				setObject(world, id, { id, defId: 'hay', at, rot: 0, size: 'M', colors: [] });
			}
			ripen(world, race, lane);
		}
	},
	goalOf(race, lane) {
		const [x, y, z] = bedOf(race, lane);
		return [x + 1, y + 0.5, z + 1];
	},
	reach(world, race, lane, pos) {
		if (!near(pos, carrots.goalOf(race, lane), REACH)) return false;
		race.sides[lane].done++;
		ripen(world, race, lane);
		return true;
	},
	drive(world, race, lane, robot, step) {
		const to = bedOf(race, lane);
		if (robot.goal?.join() !== to.join()) {
			robot.goal = to;
			robot.path = findPath(world, cellOf(robot.pos), to, laneBox(race, lane));
		}
		follow(robot, step);
	},
	flag: (race, lane) => {
		const [x, y, z] = cellIn(race, lane, 0, 0);
		return [x, y + 1, z];
	}
};
