import type { Vec3 } from '#lib/shared/save.ts';
import { objectBox, type Box } from './collide.ts';
import type { Race } from './race.ts';
import type { RaceGame } from './races/types.ts';
import { groundAt } from './robots/walk.ts';
import {
	AIR,
	COLORS,
	GRASS,
	MATERIALS,
	SIZE,
	blockAt,
	buildingBlock,
	setBlock,
	setObject,
	type World
} from './world.ts';
import { hypot } from './hypot.ts';

// The course of a race (race.ts): two lanes side by side, with a low wall round each. What is in them
// depends on the race (races/). It is laid over the island for as long as the race lasts.

const HIGHEST = 20; // the ground of a course: above it is room for the towers

const [SX, SY, SZ] = SIZE;
const WOOD = 0;
export const SIDE_COLORS = [6, 2]; // light blue for the child, yellow for the robot
/** The colour of a runner: of its car, or of its lane. */
export const colorOf = (race: Pick<Race, 'game' | 'cars'>, lane: number) =>
	race.game.car ? race.cars[lane].color : SIDE_COLORS[lane];
const WALL = buildingBlock(10, WOOD);

type Laid = Pick<Race, 'game' | 'at'>;
export const widthOf = ({ lane }: RaceGame) => 2 * lane + 1;

/** The cell on the ground of a lane, `off` from its middle and `dz` from the far end. */
export function cellIn({ game, at: [x, y, z] }: Laid, lane: number, off: number, dz: number): Vec3 {
	const wide = game.lane;
	return [x + wide / 2 + lane * wide + off, y, z + dz];
}

/** The cells a runner's feet may be in: its lane, and no higher than the race needs. */
export function laneBox(race: Laid, lane: number): Box {
	const { lane: wide, depth, top } = race.game;
	const half = wide / 2;
	const [x, y, z] = cellIn(race, lane, 1 - half, 1);
	return { min: [x, y, z], max: [x + wide - 1, y + top + 1, z + depth - 2] };
}

/**
 * The corner of the place where a course is least in the way: near `from`, on level ground, and
 * clear of what was built. A full island still has one, and what stood there comes back afterwards.
 */
export function findCourse(
	world: World,
	{ width, depth }: { width: number; depth: number },
	from: readonly number[]
): Vec3 {
	const height = new Uint8Array(SX * SZ);
	const taken = new Uint8Array(SX * SZ);
	for (let z = 0; z < SZ; z++)
		for (let x = 0; x < SX; x++) {
			height[x + SX * z] = groundAt(world, x, z);
			for (let y = 1; y < SY; y++) {
				const b = blockAt(world, x, y, z);
				if (b !== AIR && b <= COLORS * MATERIALS.length) taken[x + SX * z] = 1;
			}
		}
	for (const obj of world.objects.values()) {
		const { min, max } = objectBox(obj);
		for (let z = min[2]; z < max[2]; z++)
			for (let x = min[0]; x < max[0]; x++) taken[x + SX * z] = 1;
	}
	const [px, , pz] = from;
	let best: { at: Vec3; cost: number } | null = null;
	for (let z = 0; z <= SZ - depth; z++)
		for (let x = 0; x <= SX - width; x++) {
			const y = height[x + (width >> 1) + SX * (z + (depth >> 1))];
			if (y < 2 || y > HIGHEST) continue;
			let cost = hypot(x + width / 2 - px, z + depth / 2 - pz) / 2;
			for (let dz = 0; dz < depth && cost < (best?.cost ?? Infinity); dz++)
				for (let dx = 0; dx < width; dx++) {
					const i = x + dx + SX * (z + dz);
					cost += 10 * taken[i] + Math.abs(height[i] - y);
				}
			if (cost < (best?.cost ?? Infinity)) best = { at: [x, y, z], cost };
		}
	return best?.at ?? [(SX - width) >> 1, 3, (SZ - depth) >> 1];
}

/** Levels the ground and puts the course on it. */
export function layCourse(world: World, race: Race) {
	const { game } = race;
	const { depth, lane: wide } = game;
	const width = widthOf(game);
	const [x0, y0, z0] = race.at;
	for (const obj of [...world.objects.values()]) {
		const { min, max } = objectBox(obj);
		if (min[0] < x0 + width && max[0] > x0 && min[2] < z0 + depth && max[2] > z0)
			setObject(world, obj.id, null);
	}
	const put = (x: number, y: number, z: number, block: number) =>
		blockAt(world, x, y, z) !== block && setBlock(world, [x, y, z], block);
	for (let dz = 0; dz < depth; dz++)
		for (let dx = 0; dx < width; dx++) {
			const [x, z] = [x0 + dx, z0 + dz];
			put(x, y0 - 1, z, GRASS);
			const wall = dx % wide === 0 || dz === 0 || dz === depth - 1;
			put(x, y0, z, wall ? WALL : game.partAt((dx % wide) - wide / 2, dz, dx > wide ? 1 : 0, race));
			for (let y = y0 + 1; y < SY; y++) put(x, y, z, AIR);
		}
	game.furnish?.(world, race);
}
