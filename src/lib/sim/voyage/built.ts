import type { Isle, ObjectInstance } from '#lib/shared/save.ts';
import { decodeBlocks, encodeBlocks } from '../blocks.ts';
import { layBlocks, setObject, type World } from '../world.ts';
import { OWN, SHIP, theIsle } from './isle.ts';

// What the players have built on the second island. It is kept beside home (`world.isle`) as what differs from the island as it
// is made from numbers, so it stays small, and home and it can never get mixed.

const SAME = 255; // not a block: here it is as it was made
const text = (obj: ObjectInstance) => JSON.stringify(obj); // on a page that has got the world from another, nothing is the same instance

/** The second island as it lies here now. Null when nobody has changed anything. */
export function packIsle({ blocks, objects }: Pick<World, 'blocks' | 'objects'>): Isle | null {
	const made = theIsle();
	const loose = made.objects.filter((o) => !OWN.has(o.id));
	const was = new Map(loose.map((o) => [o.id, text(o)]));
	const isle: Isle = {
		blocks: encodeBlocks(blocks.map((b, i) => (b === made.blocks[i] ? SAME : b))),
		objects: [...objects.values()]
			.filter((o) => !OWN.has(o.id) && was.get(o.id) !== text(o))
			.sort((a, b) => (a.id < b.id ? -1 : 1)),
		gone: loose.filter((o) => !objects.has(o.id)).map((o) => o.id)
	};
	const dug = blocks.some((b, i) => b !== made.blocks[i]);
	return dug || isle.objects.length || isle.gone.length ? isle : null;
}

/** Throws when a save's second island is damaged. */
export const checkIsle = ({ blocks }: Isle) => decodeBlocks(blocks, theIsle().blocks.length, SAME);

/** Lays the second island over home, with what has been built there. The ship is still at sea. */
export function layIsle(world: World) {
	const { blocks, objects } = theIsle();
	const { isle } = world;
	const built = isle && checkIsle(isle);
	layBlocks(world, built ? built.map((b, i) => (b === SAME ? blocks[i] : b)) : blocks);
	for (const id of [...world.objects.keys()]) setObject(world, id, null);
	for (const obj of [...objects, ...(isle?.objects ?? [])])
		if (obj !== SHIP && !isle?.gone.includes(obj.id)) setObject(world, obj.id, obj);
}
