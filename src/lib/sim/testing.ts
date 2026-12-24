import { P1 } from '#lib/shared/save.ts';
import { playerOf } from './players.ts';
import { spawnRobots } from './robots/walk.ts';
import { GRASS, emptyWorld, index, type World } from './world.ts';

/** For tests: the first player. */
export const p1 = (world: World) => playerOf(world, P1);

/** For tests: a flat world of grass at y = 0, with the player and the robots standing near the middle. */
export function flatWorld(): World {
	const w = emptyWorld(1);
	for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) w.blocks[index(x, 0, z)] = GRASS;
	p1(w).pos = [32.5, 1, 32.5];
	spawnRobots(w);
	return w;
}
