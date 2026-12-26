import { AIR, SAND, SIZE, WATER, blockAt, type World } from '../world.ts';

/** The height of the water in this column: the lake, a pool or the sea (its floor is sand at 0). Null on land, and under a bridge. */
export function waterAt(world: World, x: number, z: number): number | null {
	const [cx, cz] = [Math.floor(x), Math.floor(z)];
	let y = SIZE[1] - 1;
	while (y > 0 && blockAt(world, cx, y, cz) === AIR) y--;
	const top = blockAt(world, cx, y, cz);
	if (top === WATER) return y;
	return y === 0 && top === SAND ? 1 : null;
}

/** Would a car whose wheels are at `y` be in the water here? */
export const wet = (world: World, x: number, y: number, z: number) =>
	(waterAt(world, x, z) ?? -9) >= y - 1.5;
