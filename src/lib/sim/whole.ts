import { aside } from './aside.ts';
import { decodeBlocks, encodeBlocks, fingerprint } from './serialize.ts';
import { setBlock, setObject, SIZE, type World } from './world.ts';

// All of a world, for a computer that comes to an island that somebody plays on (lib/shared-island.ts). A save (serialize.ts)
// leaves out what can be worked out again: paths, pauses, animals, undo. A world from it would go its own way from the first tick on.

/** Not part of the shared world: each page has its own. A race or a round of "Loe ja leia" is only on the page of the one who plays, and so are the stars. */
type Own = 'acc' | 'events' | 'race' | 'find' | 'challenge';

function plain(world: World) {
	const { acc: _acc, events: _events, challenge: _c, race: _race, find: _find, ...rest } = world;
	const all: Omit<World, Own> = { ...rest, ...aside(world)?.before };
	return {
		...all,
		blocks: encodeBlocks(all.blocks),
		objects: [...all.objects.values()],
		players: [...all.players],
		marks: [...all.marks]
	};
}

export type Whole = ReturnType<typeof plain>;
export const toWhole = (world: World): string => JSON.stringify(plain(world));
export const readWhole = (text: string): Whole => JSON.parse(text);

/** Makes `world` the same as `whole`. What differs is told as events, so the renderer draws it again. */
export function become(world: World, whole: Whole) {
	const { blocks, objects, players, marks, chatAt, reactAt, ...rest } = whole;
	const [sx, , sz] = SIZE;
	decodeBlocks(blocks, world.blocks.length).forEach((b, i) => {
		if (b === world.blocks[i]) return;
		setBlock(world, [i % sx, Math.floor(i / (sx * sz)), Math.floor(i / sx) % sz], b);
	});
	const now = new Map(objects.map((o) => [o.id, o]));
	for (const id of new Set([...world.objects.keys(), ...now.keys()]))
		if (JSON.stringify(world.objects.get(id)) !== JSON.stringify(now.get(id)))
			setObject(world, id, now.get(id) ?? null);
	Object.assign(world, rest, {
		objects: now, // in the same order
		players: new Map(players),
		marks: new Map(marks),
		chatAt: chatAt ?? -Infinity, // JSON has no Infinity
		reactAt: reactAt ?? -Infinity
	});
}

/** A fingerprint of all of it. Places are rounded: the last digits may differ from one browser to another. */
export function hashWhole(world: World): string {
	const round = (_: string, v: unknown) =>
		typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v;
	return fingerprint(JSON.stringify(plain(world), round));
}
