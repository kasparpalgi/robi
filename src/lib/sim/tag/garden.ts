import type { Vec3 } from '#lib/shared/save.ts';
import { EDGE, FIELD, WALL, layField } from '../match/field.ts';
import { MATERIALS, buildingBlock, type Player, type World } from '../world.ts';

// Where tag is played: the football field without its goals, and hedges to run round. They are one block high, so
// that they hide nobody, and nobody gets on them: ways lead round (`grass`), and only who has just been caught hops.

const HEDGE = buildingBlock(4, MATERIALS.indexOf('wood')); // green
/** A quarter of them, in columns from the corner. The others are its mirror images. */
const HEDGES = ['5,3', '6,3', '5,4', '9,6'];
/** Where everybody stands at the start: first the one in jam. */
const SPOTS = [
	[9, 8],
	[4, 10],
	[15, 2],
	[4, 2],
	[15, 10],
	[9, 2],
	[2, 6],
	[17, 6]
];

export const layGarden = (world: World, at: Vec3) =>
	layField(world, at, (dx, dz) => {
		const [x, z] = [Math.min(dx, FIELD.width - 1 - dx), Math.min(dz, FIELD.depth - 1 - dz)];
		if (HEDGES.includes(`${x},${z}`)) return [HEDGE];
		return x === EDGE - 1 || (x >= EDGE && z === 0) ? [WALL] : [];
	});

export const spotOf = ([x, y, z]: Vec3, n: number): Player['pos'] => {
	const [dx, dz] = SPOTS[n % SPOTS.length];
	return [x + dx + 0.5, y, z + dz + 0.5];
};
