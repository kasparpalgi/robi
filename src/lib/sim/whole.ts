import { aside, type Before } from './aside.ts';
import { decodeBlocks, encodeBlocks } from './blocks.ts';
import { fingerprint } from './serialize.ts';
import { layBlocks, setObject, type World } from './world.ts';

// All of a world, for a computer that comes to an island that somebody plays on (lib/shared-island.ts). A save (serialize.ts)
// leaves out what can be worked out again: paths, pauses, animals, undo. A world from it would go its own way from the first tick on.

/** Not part of the shared world: each page has its own. A race or a round of "Loe ja leia" is only on the page of the one who plays, and so are the stars and the cars. */
type Own = 'acc' | 'events' | 'race' | 'find' | 'challenge' | 'garage';

const pack = ({ blocks, objects, players, robots }: Before) => ({
	blocks: encodeBlocks(blocks),
	objects: [...objects.values()],
	players: [...players],
	robots
});
const unpack = (
	{ blocks, objects, players, robots }: ReturnType<typeof pack>,
	size: number
): Before => ({
	blocks: decodeBlocks(blocks, size),
	objects: new Map(objects.map((o) => [o.id, o])),
	players: new Map(players),
	robots
});

function plain(world: World) {
	const {
		acc: _acc,
		events: _events,
		challenge: _c,
		garage: _g,
		race: _race,
		find: _find,
		...rest
	} = world;
	const all: Omit<World, Own> = { ...rest, ...aside(world)?.before };
	return {
		...all,
		...pack(all),
		match: all.match && { ...all.match, before: pack(all.match.before) },
		tag: all.tag && { ...all.tag, before: pack(all.tag.before) },
		voyage: all.voyage && {
			...all.voyage,
			before: pack(all.voyage.before),
			past: { ...all.voyage.past, marks: [...all.voyage.past.marks] }
		},
		marks: [...all.marks]
	};
}

export type Whole = ReturnType<typeof plain>;
export const toWhole = (world: World): string => JSON.stringify(plain(world));
export const readWhole = (text: string): Whole => JSON.parse(text);

/** Makes `world` the same as `whole`. What differs is told as events, so the renderer draws it again. */
export function become(world: World, whole: Whole) {
	const { marks, chatAt, reactAt, match, tag, voyage, ...rest } = whole;
	const size = world.blocks.length;
	const { blocks, objects, players } = unpack(whole, size);
	layBlocks(world, blocks);
	for (const id of new Set([...world.objects.keys(), ...objects.keys()]))
		if (JSON.stringify(world.objects.get(id)) !== JSON.stringify(objects.get(id)))
			setObject(world, id, objects.get(id) ?? null);
	Object.assign(world, rest, {
		blocks: world.blocks,
		objects, // in the same order
		players,
		trips: rest.trips ?? [],
		isle: rest.isle ?? null,
		match: match && { ...match, before: unpack(match.before, size) },
		tag: tag && { ...tag, before: unpack(tag.before, size) },
		voyage: voyage && {
			...voyage,
			before: unpack(voyage.before, size),
			past: { ...voyage.past, marks: new Map(voyage.past.marks) }
		},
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
