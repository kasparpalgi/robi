import type { Vec3 } from '#lib/shared/save.ts';
import { objectBox, type Box } from '../collide.ts';
import { findCourse } from '../course.ts';
import {
	AIR,
	GRASS,
	MATERIALS,
	SIZE,
	blockAt,
	buildingBlock,
	setBlock,
	setObject,
	type World
} from '../world.ts';

// The football field: grass with a low wall round it, and a gap in the wall at each end with a goal behind it. It lies
// along x, so that both sides see it the same way: side 0 plays from the left to the right. It is laid over the island
// for as long as the match lasts (match.ts).

const [LONG, WIDE] = [16, 11]; // the grass between the walls, in blocks
export const NET = 1; // how deep a goal is
export const EDGE = NET + 1; // the goal and the wall behind it
export const GOAL = 5; // how wide
export const FIELD = { width: LONG + 2 * EDGE, depth: WIDE + 2 };

const STONE = MATERIALS.indexOf('stone');
export const WALL = buildingBlock(10, STONE); // white
const HALF = 0.3; // of the avatar's width

/** Where the players run: the grass, from corner to corner. One cell high, so that no way leads over what stands on it. */
export const grass = ([x, y, z]: Vec3): Box => ({
	min: [x + EDGE, y, z + 1],
	max: [x + EDGE + LONG, y + 1, z + 1 + WIDE]
});
export const middleOf = ([x, y, z]: Vec3): [number, number, number] => [
	x + FIELD.width / 2,
	y,
	z + FIELD.depth / 2
];
/** The x of the line that the ball has to cross in the goal of a side. */
export const lineOf = (at: Vec3, side: number) => grass(at)[side ? 'max' : 'min'][0];

export const placeField = (world: World, near: readonly number[]) => findCourse(world, FIELD, near);

/** The wall round the field, with a goal in each end. */
function edge(dx: number, dz: number) {
	const { width, depth } = FIELD;
	const end = Math.min(dx, width - 1 - dx); // columns from the nearer end
	const goal = Math.abs(dz - (depth - 1) / 2) < GOAL / 2;
	const wall = goal ? end === 0 : end === NET || (end > NET && (dz === 0 || dz === depth - 1));
	const post = !goal && end === 0 && Math.abs(dz - (depth - 1) / 2) < GOAL / 2 + 1; // beside the net
	return wall || post ? [WALL] : [];
}

/** Levels the ground and puts the field on it: `on` says which blocks stand in a column, from the ground up. */
export function layField(
	world: World,
	[x0, y0, z0]: Vec3,
	on: (dx: number, dz: number) => number[] = edge
) {
	const { width, depth } = FIELD;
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
			const blocks = on(dx, dz);
			put(x, y0 - 1, z, GRASS);
			for (let y = y0; y < SIZE[1]; y++) put(x, y, z, blocks[y - y0] ?? AIR);
		}
}

/** Nobody gets over the wall, also not in a jump. */
export function inside(at: Vec3, [x, y, z]: readonly number[]): [number, number, number] {
	const { min, max } = grass(at);
	const keep = (v: number, i: 0 | 2) => Math.min(max[i] - HALF, Math.max(min[i] + HALF, v));
	return [keep(x, 0), y, keep(z, 2)];
}
