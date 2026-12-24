import { SIDE_COLORS, cellIn } from '../course.ts';
import { AIR, blockAt, buildingBlock, setBlock, setObject, type World } from '../world.ts';
import { playerOf } from '../players.ts';
import type { Race } from '../race.ts';
import { ahead, near, type RaceGame } from './types.ts';

// "Kes toob enne kulla koju?" Timing: between the chest and home are two gates. They open and shut in
// turn, so one is always shut, and a runner has to wait for the right moment.

const CHEST = 1; // z of each part, from the far end
const GATES = [4, 8];
const HOME = 12;
const REACH = 1.6; // blocks to the chest, or to the row where the gold goes
const BODY = 0.8; // from the middle of a gate: closer than this, a runner is in it
const [WOOD, CANDY] = [0, 3];
export const GOLD = 2; // the yellow of the blocks
const GATE = buildingBlock(0, CANDY);

const isShut = (world: World, race: Race, lane: number, gate: number) =>
	blockAt(world, ...cellIn(race, lane, 0, gate)) !== AIR;

export const chest: RaceGame = {
	rival: 'piilu',
	lines: 'piilu.race',
	lane: 4,
	depth: 14,
	start: 11.5,
	top: 0,
	partAt: () => AIR,
	furnish(world, race) {
		for (const lane of race.sides.keys()) {
			const id = `race-chest-${lane}`;
			const at = cellIn(race, lane, 0, CHEST);
			const state = { on: true };
			setObject(world, id, { id, defId: 'chest', at, rot: 0, size: 'M', colors: [], state });
			for (const off of [-1, 0, 1]) {
				const [x, y, z] = cellIn(race, lane, off, HOME);
				setBlock(world, [x, y - 1, z], buildingBlock(SIDE_COLORS[lane], WOOD)); // home
			}
		}
		chest.tick!(world, race);
	},
	/** The gates take turns. One with a runner in it waits until the runner is through. */
	tick(world, race) {
		for (const [lane, side] of race.sides.entries()) {
			const turn = Math.floor(race.wait / side.gate) % 2;
			const { pos } =
				side.who === 'friend'
					? race.friend!
					: (world.robots.find((r) => r.id === side.who) ?? playerOf(world, race.by));
			for (const [i, gate] of GATES.entries()) {
				const shut = i === turn;
				if (shut === isShut(world, race, lane, gate)) continue;
				if (shut && Math.abs(pos[2] - race.at[2] - gate - 0.5) < BODY) continue;
				for (const off of [-1, 0, 1])
					for (const up of [0, 1]) {
						const [x, y, z] = cellIn(race, lane, off, gate);
						setBlock(world, [x, y + up, z], shut ? GATE : AIR);
					}
			}
		}
	},
	goalOf(race, lane) {
		const [x, y, z] = cellIn(race, lane, 0, race.sides[lane].has ? HOME : CHEST);
		return [x + 0.5, y + 0.5, z + 0.5];
	},
	reach(world, race, lane, pos) {
		const side = race.sides[lane];
		const goal = chest.goalOf(race, lane);
		if (!near(pos, side.has ? [pos[0], 0, goal[2]] : goal, REACH)) return false; // home is as wide as the lane
		if (side.has) {
			const [x, y, z] = cellIn(race, lane, (side.done % 3) - 1, HOME);
			setBlock(world, [x, y + Math.floor(side.done++ / 3), z], buildingBlock(GOLD, CANDY));
		}
		side.has = !side.has;
		return true;
	},
	drive(world, race, lane, robot, step) {
		const way = ahead(race.sides[lane], 1);
		const [x, y, z] = robot.pos;
		const to = z + way * step;
		const stop = GATES.some((gate) => {
			const left = (race.at[2] + gate + 0.5 - to) * way; // to the middle of the gate
			return left > 0 && left < BODY && isShut(world, race, lane, gate);
		});
		if (stop) robot.activity = 'idle';
		else robot.pos = [x, y, to];
	},
	flag: (race, lane) => {
		const [x, y, z] = cellIn(race, lane, 0, 0);
		return [x, y + 1, z];
	}
};
