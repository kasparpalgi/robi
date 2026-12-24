import type { Vec3 } from '#lib/shared/save.ts';
import { blocked } from './collide.ts';
import { anyone } from './players.ts';
import { groundAt } from './robots/walk.ts';
import { GRASS, blockAt, inBounds, isSolid, type World } from './world.ts';

// Free spots on the ground.

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** The columns round (x, z), nearest ring first, from `r0` to `r1` blocks away. */
export function* rings(x: number, z: number, r0: number, r1: number): Generator<[number, number]> {
	for (let r = r0; r <= r1; r++)
		for (let dx = -r; dx <= r; dx++)
			for (const dz of Math.abs(dx) === r ? range(-r, r) : r ? [-r, r] : [0])
				yield [x + dx, z + dz];
}

/** The nearest w × d patch of the island's own ground, level, with nothing on it and nobody in it. */
export function flatSpot(world: World, w: number, d: number, near: Vec3): Vec3 | null {
	for (const [x, z] of rings(near[0], near[2], 0, 20)) {
		const y = groundAt(world, x, z);
		const [min, max]: [Vec3, Vec3] = [
			[x, y, z],
			[x + w, y + 3, z + d]
		];
		if (!inBounds(min) || !inBounds(max) || blocked(world, { min, max })) continue;
		const here = ([px, , pz]: readonly number[]) =>
			px > x - 1 && px < x + w + 1 && pz > z - 1 && pz < z + d + 1;
		if (anyone(world, here)) continue;
		const level = range(x, x + w - 1).every((i) =>
			range(z, z + d - 1).every(
				(k) => blockAt(world, i, y, k) === 0 && blockAt(world, i, y - 1, k) >= GRASS
			)
		);
		if (level) return min;
	}
	return null;
}

/** A free cell beside a one-block object, level with it: to stand next to it and not on top. */
export function beside(world: World, [x, y, z]: Vec3): Vec3 {
	for (const [dx, dz] of [
		[-1, 0],
		[1, 0],
		[0, -1],
		[0, 1]
	]) {
		const [cx, cz] = [x + dx, z + dz];
		if (!isSolid(blockAt(world, cx, y - 1, cz))) continue;
		if (!blocked(world, { min: [cx, y, cz], max: [cx + 1, y + 1.8, cz + 1] })) return [cx, y, cz];
	}
	return [x, y, z];
}
