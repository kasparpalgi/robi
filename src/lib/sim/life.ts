import type { ObjectInstance, Vec3 } from '#lib/shared/save.ts';
import { defOf } from './catalog/index.ts';
import { flatSpot } from './spots.ts';
import { hideTreasures } from './treasure.ts';
import { setObject, type World } from './world.ts';

/**
 * Brings the island to life: a charging station, a first carrot bed, the hidden treasures, and
 * robots and animals with a day of their own. Works on a new island and on a saved one, and adds
 * only what has never been there.
 */
export function wake(world: World, calm = false) {
	world.living = true;
	world.calm = calm;
	if (!world.objects.has('station')) {
		// In front of the avatar and to its left. The bed is the child's: it can be moved or removed.
		if (put(world, 'station', 'station', [25, 0, 26]))
			put(world, `o${world.nextId++}`, 'carrots', [21, 0, 28]);
	}
	hideTreasures(world);
}

function put(world: World, id: string, defId: string, near: Vec3): boolean {
	const [w, , d] = defOf(defId)!.footprint;
	const at = flatSpot(world, w, d + 1, near); // and a row to stand in
	if (!at) return false;
	const obj: ObjectInstance = { id, defId, at, rot: 0, size: 'M', colors: [] };
	setObject(world, id, obj);
	return true;
}
