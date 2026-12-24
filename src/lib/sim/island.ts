import { P1, type ObjectInstance, type Size } from '#lib/shared/save.ts';
import { fits } from './collide.ts';
import { playerOf } from './players.ts';
import { createRng, type Rng } from './rng.ts';
import { spawnRobots } from './robots/walk.ts';
import {
	AIR,
	DIRT,
	GRASS,
	ROCK,
	SAND,
	SIZE,
	WATER,
	blockAt,
	emptyWorld,
	index,
	type World
} from './world.ts';

// The island, made from the seed: a sea floor, a beach, a meadow, a small lake, a hill with a cave
// and two forests. The hill, the lake and the forests each take a quarter, in a seeded order.

const [SX, , SZ] = SIZE;
export const MEADOW = 3; // the meadow's top is at y = 3, and the player stands there
const HILL_R = 10;
const HILL_PEAK = 7; // blocks above the meadow
type Spot = { x: number; z: number };

/** Where the hill, the lake and the forests are. The generator goes on to place the trees. */
export function layout(seed: number): { rng: Rng; hill: Spot; lake: Spot; woods: Spot[] } {
	const rng = createRng(seed);
	const quarters = [18, 46].flatMap((x) => [18, 46].map((z) => ({ x, z })));
	const [hill, lake, ...woods] = [0, 1, 2, 3].map(() => {
		const q = quarters.splice(rng.int(0, quarters.length - 1), 1)[0];
		return { x: q.x + rng.int(-2, 2), z: q.z + rng.int(-2, 2) };
	});
	return { rng, hill, lake, woods };
}

export function createWorld(seed: number, meta: { id?: string; createdAt?: string } = {}): World {
	const world = emptyWorld(seed, meta);
	const { rng, hill, lake, woods } = layout(seed);
	for (let x = 0; x < SX; x++) for (let z = 0; z < SZ; z++) column(world, x, z, hill, lake);
	carveCave(world, hill);
	for (const wood of woods) plantWood(world, rng, wood);
	playerOf(world, P1).pos = [SX / 2 + 0.5, MEADOW, SZ / 2 + 0.5];
	spawnRobots(world);
	return world;
}

/** Fills one column from the bottom: rock, then dirt, then grass, or all sand; water up to the meadow. */
function column(world: World, x: number, z: number, hill: Spot, lake: Spot) {
	const { h, sand, water } = ground(x, z, hill, lake);
	for (let y = 0; y < Math.max(h, MEADOW); y++) {
		let b = water ? WATER : AIR;
		if (y < h) b = sand ? SAND : y === h - 1 ? GRASS : y >= h - 3 ? DIRT : ROCK;
		world.blocks[index(x, y, z)] = b;
	}
}

/** How high the ground is (its top is at y = h), and what it is made of. */
function ground(x: number, z: number, hill: Spot, lake: Spot) {
	// A rounded square with a gently wavy shore, as in task 002.
	const dx = (x + 0.5 - SX / 2) / (SX / 2);
	const dz = (z + 0.5 - SZ / 2) / (SZ / 2);
	const shore = 0.97 + 0.025 * Math.sin(Math.atan2(dz, dx) * 6);
	const d = Math.hypot(dx * dx, dz * dz) ** 0.5;
	if (d > shore) return { h: 1, sand: true, water: false }; // the sea floor
	if (d > shore - 0.09) return { h: 2, sand: true, water: false }; // the beach
	const l = Math.hypot((x - lake.x) / 7, (z - lake.z) / 5);
	if (l < 1) return { h: l < 0.6 ? 1 : 2, sand: true, water: true };
	if (l < 1.25) return { h: MEADOW, sand: true, water: false }; // the lake's sandy edge
	const r = Math.hypot(x - hill.x, z - hill.z) / HILL_R;
	return {
		h: r < 1 ? MEADOW + Math.round(HILL_PEAK * (1 - r * r)) : MEADOW,
		sand: false,
		water: false
	};
}

/** A small room under the hilltop, and a tunnel from it out towards the island's middle. */
function carveCave(world: World, hill: Spot) {
	const alongX = Math.abs(SX / 2 - hill.x) >= Math.abs(SZ / 2 - hill.z);
	const dir = Math.sign(alongX ? SX / 2 - hill.x : SZ / 2 - hill.z) || 1;
	const dig = (u: number, v: number, y: number) => {
		const [x, z] = alongX ? [hill.x + u * dir, hill.z + v] : [hill.x + v, hill.z + u * dir];
		world.blocks[index(x, y, z)] = AIR;
	};
	for (let u = -2; u <= HILL_R; u++)
		for (let v = -2; v <= 2; v++)
			for (let y = MEADOW; y < MEADOW + 3; y++) {
				const room = u <= 2;
				if (room || (Math.abs(v) <= 1 && y < MEADOW + 2)) dig(u, v, y);
			}
}

/** Trees on a loose grid around the spot, on meadow grass only. */
function plantWood(world: World, rng: Rng, spot: Spot) {
	const sizes: Size[] = ['S', 'M', 'L'];
	for (let gx = -2; gx <= 2; gx++)
		for (let gz = -2; gz <= 2; gz++) {
			if (gx * gx + gz * gz > 5 || !rng.chance(0.6)) continue;
			const x = spot.x + gx * 3 + rng.int(0, 1);
			const z = spot.z + gz * 3 + rng.int(0, 1);
			if (blockAt(world, x, MEADOW - 1, z) !== GRASS) continue;
			const tree: ObjectInstance = {
				id: `o${world.nextId}`,
				defId: 'tree',
				at: [x, MEADOW, z],
				rot: rng.pick([0, 1, 2, 3] as const),
				size: rng.pick(sizes),
				colors: []
			};
			if (!fits(world, tree)) continue;
			world.objects.set(tree.id, tree);
			world.nextId++;
		}
}
