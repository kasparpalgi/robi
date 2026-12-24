import type { Vec3 } from '#lib/shared/save.ts';
import { MEADOW, layout } from './island.ts';
import { groundAt, padOf } from './robots/walk.ts';
import { SAND, SIZE, blockAt, type World } from './world.ts';
import { hypot } from './hypot.ts';

// The places on the island that have a name (et.places): where Piilu goes to look around, and
// where the treasures are. They follow from the seed, so they are not saved.

export const PLACES = ['beach', 'cave', 'forest', 'lake', 'hill', 'home'] as const;
export type Place = (typeof PLACES)[number];

export function placesOf(world: World): Record<Place, Vec3> {
	const { hill, lake, woods } = layout(world.seed);
	const top = (x: number, z: number): Vec3 => [x, groundAt(world, x, z), z];
	const middle = SIZE[0] / 2;
	// The beach straight ahead of the middle: from the sea inwards to the first dry sand, and a step more.
	let shore = SIZE[2] - 1;
	while (shore > middle && blockAt(world, middle, 1, shore) !== SAND) shore--;
	return {
		beach: top(middle, shore - 1),
		cave: [hill.x, MEADOW, hill.z],
		forest: top(woods[0].x, woods[0].z),
		lake: top(lake.x + (lake.x < middle ? 8 : -8), lake.z), // its sandy edge
		hill: top(hill.x, hill.z),
		home: padOf(world, 'tilk') // the middle one
	};
}

/** The named place within 12 blocks of a spot, if there is one. */
export function placeNear(world: World, at: Vec3): Place | undefined {
	const places = placesOf(world);
	const far = (p: Place) => hypot(places[p][0] - at[0], places[p][2] - at[2]);
	const [nearest] = PLACES.toSorted((a, b) => far(a) - far(b));
	return far(nearest) <= 12 ? nearest : undefined;
}
