import { SIDE_COLORS, cellIn } from '../course.ts';
import { AIR, buildingBlock, setBlock } from '../world.ts';
import { ahead, near, type RaceGame } from './types.ts';

// "Kes ehitab torni enne valmis?" Jumping: run to the pile, take a block, jump over the step and put
// the block on the tower. A block is taken and placed by coming close enough.

const TOWER = 1; // z of each part, from the far end
const STEP = 6;
const PILE = 10;
const REACH = 1.6; // blocks to the middle of the pile or the tower
const HOP = { reach: 1.5, height: 1.6 }; // Kopp's jump over the step
const [WOOD, CANDY] = [0, 3];

export const tower: RaceGame = {
	rival: 'kopp',
	lines: 'kopp.race',
	lane: 4,
	depth: 12,
	start: 8.5,
	top: 1,
	partAt: (_, dz, lane) =>
		dz === STEP
			? buildingBlock(0, CANDY)
			: dz === PILE
				? buildingBlock(SIDE_COLORS[lane], CANDY)
				: AIR,
	furnish(world, race) {
		for (const lane of race.sides.keys()) {
			const [x, y, z] = cellIn(race, lane, 0, TOWER);
			setBlock(world, [x, y - 1, z], buildingBlock(SIDE_COLORS[lane], WOOD)); // the marked spot
		}
	},
	goalOf(race, lane) {
		const [x, y, z] = cellIn(race, lane, 0, race.sides[lane].has ? TOWER : PILE);
		return [x + 0.5, y + 0.5, z + 0.5];
	},
	reach(world, race, lane, pos) {
		const side = race.sides[lane];
		const goal = tower.goalOf(race, lane);
		// The pile is as wide as the lane.
		if (!near(pos, side.has ? goal : [pos[0], 0, goal[2]], REACH)) return false;
		if (side.has) {
			const [x, y, z] = cellIn(race, lane, 0, TOWER);
			setBlock(world, [x, y + side.done++, z], buildingBlock(SIDE_COLORS[lane], CANDY));
		}
		side.has = !side.has;
		return true;
	},
	drive(_, race, lane, robot, step) {
		const [x, , z] = robot.pos;
		const to = z + ahead(race.sides[lane], -1) * step;
		const off = (to - race.at[2] - STEP - 0.5) / HOP.reach; // from the step, -1..1 while it jumps
		robot.pos = [x, race.at[1] + Math.max(0, HOP.height * (1 - off * off)), to];
	},
	flag(race, lane) {
		const [x, y, z] = cellIn(race, lane, 0, TOWER);
		return [x, y + race.sides[lane].goal, z];
	}
};
