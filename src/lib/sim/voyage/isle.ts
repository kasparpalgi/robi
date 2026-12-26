import type { ObjectInstance, Rot, Vec3 } from '#lib/shared/save.ts';
import { hypot } from '../hypot.ts';
import { createRng } from '../rng.ts';
import {
	AIR,
	BARK,
	DIRT,
	ICE,
	MATERIALS,
	ROCK,
	SAND,
	SIZE,
	SNOW,
	WATER,
	buildingBlock,
	index
} from '../world.ts';
import { RUN, STREAM, fromLine } from './line.ts';

// The second island (voyage.ts): snow, with a waterfall, a very big tree and a bridge. It is the same one for everybody and every time, made
// here from numbers, so every page of a shared island has the same. In each of the three is a secret place. What the players
// build there is kept apart (built.ts).

export const PLACES = ['fall', 'tree', 'bridge'] as const;
export type Secret = (typeof PLACES)[number];

const LAND = 3; // the snow's top is at y = 3, as the meadow at home
/** The middle of each secret place: the cave behind the waterfall, inside the tree, and under the bridge. */
export const SECRETS: Record<Secret, Vec3> = {
	fall: [32, LAND, 13],
	tree: [14, LAND, 36],
	bridge: [45, LAND, 37]
};
/** Where one can look in: Piilu waits here for a child who has not found it. */
export const DOORS: Record<Secret, Vec3> = {
	fall: [32, LAND - 1, 22],
	tree: [14, LAND, 32],
	bridge: [45, LAND - 1, 33]
};
export const CHEST = 'far-chest';
/** Stars that everybody sees, on top of things and far off. */
export const OPEN_STARS = [
	[32, 14],
	[45, 39],
	[45, 48],
	[8, 28],
	[55, 30]
] as const;

/** The ship at the beach. */
export const SHIP: ObjectInstance = thing('ship', 'ship', [31, 1, 58], 2);
/** The sledge at the top of the mountain, and the ramp on its way down (run.ts). */
export const SLED = thing('sled', 'sled', [32, 15, 15], 3);
export const RAMP = thing('far-ramp', 'ramp', [54, LAND, 32], 2, [6, 10]);
/** Everybody's first step on the snow. */
export const LANDING: Vec3 = [32, LAND, 54];

function thing(id: string, defId: string, at: Vec3, rot: Rot = 0, colors: number[] = []) {
	return { id, defId, at, rot, size: 'M', colors } satisfies ObjectInstance;
}

/** What is hidden in the cave: it stands beside the chest when that is open. */
export const GIFT = thing('far-gift', 'snowman', [34, LAND, 13]);
/** What belongs to the island, and is the same on every voyage: nobody moves it. All the rest is the players' own. */
export const OWN = new Set([SHIP.id, SLED.id, RAMP.id, CHEST, GIFT.id]);

const [SX, , SZ] = SIZE;
const TOP = 13; // blocks: the mountain, above the snow
const [WIDE, CLIFF] = [14, 20]; // how wide it is, and the last row before the cliff
const FALL = [31, 33]; // the waterfall's columns
const HALF = 2.2; // of the stream's width
const TRACK = 1.4; // and of the sledge run's
const DECK = LAND + 2; // the bridge's own blocks

const inside = (x: number, z: number, [cx, cz, rx, rz]: readonly number[]) =>
	hypot((x - cx) / rx, (z - cz) / rz) < 1;
const POOL = [32, 25, 6, 4.5];
const LAKE = [45, 48, 8, 5.5]; // frozen

/** The ground of a column: how high, what is on its top, and whether water stands on it. */
function ground(x: number, z: number): { h: number; top: number; wet?: boolean } {
	const [dx, dz] = [(x + 0.5 - SX / 2) / (SX / 2), (z + 0.5 - SZ / 2) / (SZ / 2)];
	const r2 = dx * dx + dz * dz;
	const wave = (4 * dx * dz * (dx * dx - dz * dz)) / (r2 * r2); // round the island, −1..1
	const out = Math.sqrt(hypot(dx * dx, dz * dz)) - 0.03 * wave;
	const harbour = z >= SHIP.at[2] - 1 && Math.abs(x - SHIP.at[0] - 1) < 4;
	if (out > 0.88 || harbour) return { h: 1, top: SAND };
	const track = fromLine(x + 0.5, z + 0.5, RUN) < TRACK ? ICE : SNOW;
	const near = hypot(x - 32, z - 16) / WIDE;
	if (near < 1 && z <= CLIFF) {
		const h = LAND + Math.round(TOP * (1 - near));
		if (h > LAND) return { h, top: track };
	}
	if (out > 0.82) return { h: 2, top: SNOW };
	if (inside(x, z, LAKE)) return { h: LAND, top: ICE };
	if (inside(x, z, POOL) || fromLine(x, z, STREAM) < HALF)
		return { h: LAND - 1, top: SAND, wet: true };
	return { h: LAND, top: track };
}
export const heightAt = (x: number, z: number) => ground(x, z).h;

const EDGE = ground(FALL[0], CLIFF).h - 1; // where the brook falls
/** The water in the air: only drawn (render/voyage/), one walks through it. */
export const FALLS = {
	x: FALL[0],
	z: CLIFF + 1,
	width: FALL[1] - FALL[0] + 1,
	low: LAND - 0.15,
	high: EDGE + 0.85
};

interface Isle {
	blocks: Uint8Array;
	objects: ObjectInstance[];
}
let made: Isle | null = null;
/** The cells of the island and what stands on it, before anybody has built there. Not to be changed. */
export const theIsle = () => (made ??= makeIsle());

function makeIsle(): Isle {
	const blocks = new Uint8Array(SIZE[0] * SIZE[1] * SIZE[2]);
	const rng = createRng(51);
	const at = (x: number, y: number, z: number) => blocks[index(x, y, z)];
	const put = (x: number, y: number, z: number, b: number) => (blocks[index(x, y, z)] = b);
	const fill = ([x0, y0, z0]: Vec3, [x1, y1, z1]: Vec3, b: number) => {
		for (let y = y0; y <= y1; y++)
			for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, y, z, b);
	};

	for (let x = 0; x < SX; x++)
		for (let z = 0; z < SZ; z++) {
			const { h, top, wet } = ground(x, z);
			for (let y = 0; y < h; y++)
				put(x, y, z, y === h - 1 ? top : h > LAND ? (rng.chance(0.12) ? ICE : ROCK) : DIRT);
			if (wet) put(x, h, z, WATER);
		}

	// The brook on the mountain that falls over the cliff, and behind it a way into a room of ice.
	fill([FALL[0], EDGE + 1, CLIFF - 3], [FALL[1], EDGE + 4, CLIFF], AIR);
	fill([FALL[0], EDGE, CLIFF - 3], [FALL[1], EDGE, CLIFF], WATER);
	fill([28, 2, 9], [36, 7, 16], ICE);
	fill([29, LAND, 10], [35, 6, 15], AIR);
	fill([FALL[0], LAND, 16], [FALL[1], LAND + 2, CLIFF], AIR);

	// The bridge: open below, and in the middle three stones to stand on.
	const [bx, , bz] = SECRETS.bridge;
	for (let k = -5; k <= 5; k++)
		for (let z = bz - 2; z <= bz + 2; z++) {
			const [x, up] = [bx + k, Math.min(DECK, DECK + 3 - Math.abs(k))];
			fill([x, Math.abs(k) < 3 ? DECK : LAND, z], [x, up, z], ICE);
			if (Math.abs(k) < 4 && Math.abs(z - bz) === 2) put(x, up + 1, z, SNOW);
		}
	for (const z of [bz - 1, bz, bz + 1]) put(bx, LAND - 1, z, ROCK);

	// The big tree: hollow, with its door on the side that one does not see from the ship.
	const [tx, , tz] = SECRETS.tree;
	const leaf = buildingBlock(5, MATERIALS.indexOf('wood'));
	for (let x = tx - 7; x <= tx + 7; x++)
		for (let z = tz - 7; z <= tz + 7; z++)
			for (let y = 18; y > 9; y--)
				if (hypot((x - tx) / 6.5, (y - 12.5) / 4, (z - tz) / 6.5) < 1)
					put(x, y, z, at(x, y + 1, z) === AIR ? SNOW : leaf);
	fill([tx - 2, LAND, tz - 2], [tx + 2, 12, tz + 2], BARK);
	fill([tx - 1, LAND, tz - 1], [tx + 1, LAND + 4, tz + 1], AIR);
	fill([tx, LAND, tz - 2], [tx, LAND + 2, tz - 2], AIR);

	const objects: ObjectInstance[] = [
		SHIP,
		SLED,
		RAMP,
		thing(CHEST, 'chest', [32, LAND, 11]),
		thing('far-man-1', 'snowman', [27, LAND, 50], 0, [0, 1]),
		thing('far-man-2', 'snowman', [38, LAND, 48], 0, [8, 2]),
		thing('far-slide', 'slide', [24, LAND, 42], 0, [9, 6]),
		thing('far-swing', 'swing', [34, LAND, 38], 0, [6, 2])
	];
	// Snowy trees on open snow, not where one arrives, nor at the big tree's door.
	const clear = [LANDING, SECRETS.tree, DOORS.tree, ...objects.map((o) => o.at)];
	for (let gx = 6; gx < 60; gx += 5)
		for (let gz = 20; gz < 56; gz += 5) {
			const [x, z] = [gx + rng.int(0, 3), gz + rng.int(0, 3)];
			const color = rng.pick([10, 10, 6]);
			const size = rng.pick(['S', 'M', 'L'] as const);
			if (!rng.chance(0.6) || at(x, LAND - 1, z) !== SNOW || at(x, LAND, z) !== AIR) continue;
			if (clear.some((c) => hypot(c[0] - x, c[2] - z) < 6) || Math.abs(x - bx) < 8) continue;
			if (fromLine(x + 0.5, z + 0.5, RUN) < 3) continue;
			objects.push({ ...thing(`far-tree-${x}-${z}`, 'tree', [x, LAND, z], 0, [color]), size });
		}
	return { blocks, objects };
}
