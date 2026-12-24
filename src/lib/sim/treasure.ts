import type { ObjectInstance, Vec3 } from '#lib/shared/save.ts';
import { fits } from './collide.ts';
import { placeNear, placesOf, type Place } from './places.ts';
import { remember } from './robots/memory.ts';
import { say } from './robots/speak.ts';
import { flatSpot } from './spots.ts';
import { setObject, type World } from './world.ts';

// Three chests, each with an object that stays locked in 🎠 until its chest is opened. Piilu finds
// them and leads the child there (robots/lead.ts); a child who finds one alone may open it too.

const HIDDEN: [what: string, place: Place, dx: number, dz: number][] = [
	['trampoline', 'beach', 3, 1],
	['balloon', 'forest', 1, 1],
	['rocket', 'cave', 2, 2] // a corner of the room
];

export const TREASURES = HIDDEN.map(([what]) => what);

export const chestOf = (world: World, what: string) => world.objects.get(`chest-${what}`);
/** Is this object still in a chest? */
export const locked = (world: World, defId: string) =>
	world.treasures.some((t) => t.id === defId && !t.found);

/** Hides the chests, once for each world. What an older world already has is not taken away. */
export function hideTreasures(world: World) {
	if (world.treasures.length) return;
	const places = placesOf(world);
	for (const [what, place, dx, dz] of HIDDEN) {
		const [x, y, z] = places[place];
		const chest = (at: Vec3): ObjectInstance => ({
			id: `chest-${what}`,
			defId: 'chest',
			at,
			rot: 0,
			size: 'M',
			colors: []
		});
		const spot: Vec3 = [x + dx, y, z + dz];
		// The cave is under the hill, where flatSpot does not look.
		const at = place === 'cave' && fits(world, chest(spot)) ? spot : flatSpot(world, 1, 1, spot);
		const found = !at || [...world.objects.values()].some((o) => o.defId === what);
		world.treasures.push({ id: what, at: at ?? spot, found });
		if (!found) setObject(world, `chest-${what}`, chest(at));
	}
}

/** The child opens a chest: what was in it can be placed from now on. */
export function openChest(world: World, chest: ObjectInstance) {
	const treasure = world.treasures.find((t) => chest.id === `chest-${t.id}`);
	if (!treasure || treasure.found) return;
	treasure.found = true;
	setObject(world, chest.id, { ...chest, state: { on: true } });
	const near = placeNear(world, chest.at);
	remember(world, 'piilu', { kind: 'found', what: treasure.id, near, with: 'child' });
	const piilu = world.robots.find((r) => r.id === 'piilu');
	if (piilu) say(world, piilu, treasure.id === 'trampoline' ? 'trampoline' : 'newThing');
}
