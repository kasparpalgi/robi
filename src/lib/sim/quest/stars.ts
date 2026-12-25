import type { Vec3 } from '#lib/shared/save.ts';
import { blocked } from '../collide.ts';
import { placesOf } from '../places.ts';
import type { Rng } from '../rng.ts';
import { flatSpot } from '../spots.ts';
import { SIZE, type World } from '../world.ts';
import { hypot } from '../hypot.ts';

// Stars lie about the island during an adventure: one at every place that has a name, a secret one in the cave, and the
// rest anywhere. Whoever walks through one has it, and it counts for everybody.

export interface Star {
	at: Vec3;
	got: boolean;
}
const ANYWHERE = 5;
const NEAR = 1.2; // blocks

export function scatter(world: World, rng: Rng): Star[] {
	const { cave, ...places } = placesOf(world);
	const inCave = !blocked(world, { min: cave, max: cave.map((v) => v + 1) as Vec3 });
	const anywhere = Array.from({ length: ANYWHERE }, () => rng.int(8, SIZE[0] - 9)).map(
		(x): Vec3 => [x, 0, rng.int(8, SIZE[2] - 9)]
	);
	const open = [...Object.values(places), ...anywhere].map((near) => flatSpot(world, 1, 1, near));
	const cells = [...(inCave ? [cave] : []), ...open.filter((at) => at !== null)];
	const known = new Map(cells.map((at) => [at.join(), at])); // never two in one place
	return [...known.values()].map((at) => ({ at, got: false }));
}

/** Whoever stands at a star takes it. */
export function pickStars(world: World, stars: Star[]) {
	for (const star of stars) {
		if (star.got) continue;
		const [x, y, z] = star.at;
		const by = [...world.players].find(
			([, { pos }]) => hypot(pos[0] - x - 0.5, pos[2] - z - 0.5) < NEAR && Math.abs(pos[1] - y) < 2
		)?.[0];
		if (!by) continue;
		star.got = true;
		world.album.stars++;
		world.events.push({ t: 'gotStar', by });
	}
}
