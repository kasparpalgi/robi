import type { ObjectInstance, Vec3 } from '#lib/shared/save.ts';
import { defOf } from '../catalog/index.ts';
import { blocked, type Box } from '../collide.ts';
import { cellOf, findPath } from '../path.ts';
import { groundAt } from '../robots/walk.ts';
import { rings } from '../spots.ts';
import type { World } from '../world.ts';
import { LANDING, OPEN_STARS, SECRETS } from './isle.ts';
import { RUN, fromLine } from './line.ts';
import { TOP } from './sled.ts';

// On the second island one may build and dig nearly everywhere, but nobody can shut a secret place, or anybody in. Some ground stays as
// it is (`kept`). What would close the last way to a secret place is taken back at once (`waysOpen`, commands.ts). And who
// has got into a pit, or behind walls all round, climbs out (`helpOut`).

/** Whole columns, from x and z to x and z: the harbour, the cave with the waterfall and its pool, the big tree, the bridge, and each star. */
const KEPT = [
	[26, 49, 38, 63],
	[28, 9, 36, 24],
	[11, 31, 17, 39],
	[39, 32, 51, 42],
	...OPEN_STARS.map(([x, z]) => [x - 1, z - 1, x + 1, z + 1])
];
const TRACK = 2.5; // blocks on each side of the sledge run

/** Is some of this box where the second island stays as it is? */
export function kept({ voyage }: World, { min, max }: Box): boolean {
	if (!voyage) return false;
	for (let x = Math.floor(min[0]); x < max[0]; x++)
		for (let z = Math.floor(min[2]); z < max[2]; z++) {
			if (KEPT.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) return true;
			if (fromLine(x + 0.5, z + 0.5, RUN) < TRACK) return true;
		}
	return false;
}

/** A door or a car does not shut anything: a tap opens the one, and the other drives off. */
const gives = (o: ObjectInstance) => {
	const def = defOf(o.defId);
	return Boolean(def?.shut || def?.seats);
};
function leads(world: World, from: Vec3, to: Vec3, falls = false) {
	const end = findPath(world, from, to, undefined, gives, falls).at(-1) ?? from;
	return end.every((v, i) => v === to[i]);
}

/** Can one still walk between the ship and every secret place, and the sledge? A step goes both ways. Looked for from there: it is soon clear when one is shut. */
export const waysOpen = (world: World) =>
	[...Object.values(SECRETS), TOP].every((at) => leads(world, at, LANDING));

/** Whoever finds no way back to the ship is put on top of what is round them, the nearest place that has one. */
export function helpOut(world: World) {
	const feet = [...world.players.values()].filter((p) => p.onGround && !p.ride && !p.seat);
	for (const one of [...feet, ...world.robots]) {
		const at = cellOf(one.pos);
		if (leads(world, at, LANDING, true)) continue;
		for (const [x, z] of rings(at[0], at[2], 0, 30)) {
			const y = groundAt(world, x, z);
			const box: Box = { min: [x + 0.2, y, z + 0.2], max: [x + 0.8, y + 1.8, z + 0.8] };
			if (blocked(world, box) || !leads(world, [x, y, z], LANDING, true)) continue;
			one.pos = [x + 0.5, y, z + 0.5];
			one.path = [];
			break;
		}
	}
}
