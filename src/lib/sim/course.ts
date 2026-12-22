import type { Vec3 } from '#lib/shared/save.ts';
import { objectBox } from './collide.ts';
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

// The course of a race (race.ts): two lanes side by side, with a low wall round each. At the far end
// is the spot for the tower, at the near end a pile of blocks, and between them a step to jump over.
// It is laid over the island for as long as the race lasts.

export const WIDTH = 9;
export const DEPTH = 12;
const LANE = 4; // from one lane to the next: three cells and a wall
const TOWER = 1; // z of each part, from the far end
export const STEP = 6;
const PILE = 10;
export const START = 8.5;
const HIGHEST = 20; // the ground of a course: above it is room for the towers

const [SX, SY, SZ] = SIZE;
const [WOOD, CANDY] = [0, 3];
export const SIDE_COLORS = [6, 2]; // light blue for the child, yellow for Kopp
const WALL = buildingBlock(10, WOOD);
const HURDLE = buildingBlock(0, CANDY);

/** The middle of a lane, and where its tower, its pile and its runner's start are. */
export function laneOf([x, y, z]: Vec3, lane: number) {
	const middle = x + 2 + lane * LANE;
	return {
		x: middle + 0.5,
		tower: [middle, y, z + TOWER] as Vec3,
		pile: [middle, y, z + PILE] as Vec3,
		start: [middle + 0.5, y, z + START] as [number, number, number]
	};
}

/**
 * The corner of the place where a course is least in the way: near the avatar, on level ground, and
 * clear of what was built. A full island still has one, and what stood there comes back afterwards.
 */
export function findCourse(world: World): Vec3 {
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
	const [px, , pz] = world.player.pos;
	let best: { at: Vec3; cost: number } | null = null;
	for (let z = 0; z <= SZ - DEPTH; z++)
		for (let x = 0; x <= SX - WIDTH; x++) {
			const y = height[x + 4 + SX * (z + STEP)];
			if (y < 2 || y > HIGHEST) continue;
			let cost = Math.hypot(x + WIDTH / 2 - px, z + DEPTH / 2 - pz) / 2;
			for (let dz = 0; dz < DEPTH && cost < (best?.cost ?? Infinity); dz++)
				for (let dx = 0; dx < WIDTH; dx++) {
					const i = x + dx + SX * (z + dz);
					cost += 10 * taken[i] + Math.abs(height[i] - y);
				}
			if (cost < (best?.cost ?? Infinity)) best = { at: [x, y, z], cost };
		}
	return best?.at ?? [(SX - WIDTH) >> 1, 3, (SZ - DEPTH) >> 1];
}

/** What stands on the ground of the course at (dx, dz) from its corner. */
function partAt(dx: number, dz: number): number {
	if (dx % LANE === 0 || dz === 0 || dz === DEPTH - 1) return WALL;
	if (dz === STEP) return HURDLE;
	if (dz === PILE) return buildingBlock(SIDE_COLORS[dx > LANE ? 1 : 0], CANDY);
	return AIR;
}

/** Levels the ground and puts the course on it. */
export function layCourse(world: World, [x0, y0, z0]: Vec3) {
	for (const obj of [...world.objects.values()]) {
		const { min, max } = objectBox(obj);
		if (min[0] < x0 + WIDTH && max[0] > x0 && min[2] < z0 + DEPTH && max[2] > z0)
			setObject(world, obj.id, null);
	}
	const put = (x: number, y: number, z: number, block: number) =>
		blockAt(world, x, y, z) !== block && setBlock(world, [x, y, z], block);
	for (let dz = 0; dz < DEPTH; dz++)
		for (let dx = 0; dx < WIDTH; dx++) {
			const [x, z] = [x0 + dx, z0 + dz];
			put(x, y0 - 1, z, GRASS);
			put(x, y0, z, partAt(dx, dz));
			for (let y = y0 + 1; y < SY; y++) put(x, y, z, AIR);
		}
	for (const lane of [0, 1]) {
		const [x, y, z] = laneOf([x0, y0, z0], lane).tower;
		put(x, y - 1, z, buildingBlock(SIDE_COLORS[lane], WOOD)); // the marked spot
	}
}
