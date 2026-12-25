import { playerOf } from './players.ts';
import { SIZE, setBlock, setObject, type Player, type World } from './world.ts';

// What is played beside the island, on this page only: a race (race.ts) or "Loe ja leia" (find.ts). The island waits
// meanwhile, and afterwards everything is exactly as it was before. Football (match/) lies over the island in the same way, but for everybody.

export type Before = Pick<World, 'blocks' | 'objects' | 'players' | 'robots'>;

/** The race or the round that goes on, with the island as it was before it. */
export const aside = (world: World) => world.race ?? world.find;

/** What the rest of the island waits for: one of those, or football, which everybody on the island plays (match/match.ts). */
export const pausedBy = (world: World) => aside(world) ?? world.match;

export const islandNow = (world: World): Before => ({
	blocks: world.blocks.slice(),
	objects: new Map(world.objects),
	players: new Map([...world.players].map(([id, one]) => [id, { ...one }])),
	robots: world.robots.map((r) => ({ ...r }))
});

export function putBack(world: World, { blocks, objects, players, robots }: Before) {
	const [sx, , sz] = SIZE;
	blocks.forEach((b, i) => {
		if (b === world.blocks[i]) return;
		setBlock(world, [i % sx, Math.floor(i / (sx * sz)), Math.floor(i / sx) % sz], b);
	});
	for (const id of new Set([...world.objects.keys(), ...objects.keys()]))
		if (world.objects.get(id) !== objects.get(id)) setObject(world, id, objects.get(id) ?? null);
	world.objects = objects; // in their old order
	for (const [id, p] of players) Object.assign(playerOf(world, id), p);
	world.robots.forEach((r, i) => Object.assign(r, robots[i]));
}

/** The avatar stops where it is. */
export function stand(p: Player) {
	p.path = [];
	p.target = null;
	p.steer = { x: 0, z: 0, jump: false };
}
