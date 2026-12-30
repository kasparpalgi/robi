import type { Vec3 } from '#lib/shared/save.ts';
import { aside } from '#lib/sim/aside.ts';
import { defOf } from '#lib/sim/catalog/index.ts';
import { objectBox } from '#lib/sim/collide.ts';
import type { Command } from '#lib/sim/commands.ts';
import { playerOf } from '#lib/sim/players.ts';
import { dirtyFor } from '#lib/sim/quest/wash.ts';
import type { World } from '#lib/sim/world.ts';

const NEAR = 2.5; // blocks

/** ✋ on the keyboard or a controller: what a player without a mouse means by it, where it is now. */
export function actionOf(world: World, id: string): Command | null {
	if (aside(world)) return null;
	if (world.match) return { t: 'kick' };
	if (world.tag) return { t: 'chase' };
	const { pos, seat } = playerOf(world, id);
	if (!seat?.wheel && dirtyFor(world, id).length) return { t: 'wash' };
	if (seat) return { t: 'getOut' };
	let best: { id: string; far: number } | null = null;
	for (const obj of world.objects.values()) {
		if (!defOf(obj.defId)) continue;
		const far = fromBox(pos, objectBox(obj));
		if (far <= (best?.far ?? NEAR)) best = { id: obj.id, far };
	}
	return best && { t: 'tapObject', id: best.id };
}

/** How far a point is from a box, 0 inside it. */
const fromBox = (at: readonly number[], { min, max }: { min: Vec3; max: Vec3 }) =>
	Math.hypot(...at.map((v, i) => Math.max(min[i] - v, 0, v - max[i])));
