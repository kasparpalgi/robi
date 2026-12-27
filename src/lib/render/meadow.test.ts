import { InstancedMesh, Matrix4 } from 'three';
import { expect, it } from 'vitest';
import { apply } from '#lib/sim/commands.ts';
import { widthOf } from '#lib/sim/course.ts';
import { createWorld } from '#lib/sim/island.ts';
import { endRace, startRace } from '#lib/sim/race.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import { GRASS, drainEvents, blockAt, type World } from '#lib/sim/world.ts';
import { createMeadow } from './meadow.ts';

/** The columns where something grows now, as "x,z", and how high its foot is. */
function grown(meadow: ReturnType<typeof createMeadow>) {
	const found = new Map<string, number>();
	const at = new Matrix4();
	for (const mesh of meadow.group.children as InstancedMesh[])
		for (let i = 0; i < mesh.count; i++) {
			mesh.getMatrixAt(i, at);
			const [x, y, z] = at.elements.slice(12, 15);
			if (Math.abs(at.elements[5]) > 0) found.set([x, z].map(Math.floor).join(), y);
		}
	return found;
}
function island() {
	const world = createWorld(1);
	spawnRobots(world);
	const meadow = createMeadow(world);
	meadow.update(0);
	drainEvents(world);
	return { world, meadow };
}
const go = (world: World, meadow: ReturnType<typeof createMeadow>) => {
	meadow.changed(drainEvents(world));
	meadow.update(1);
	return grown(meadow);
};

it('grows on the grass, and never on sand, in the water or under a thing', () => {
	const { world, meadow } = island();
	const plants = grown(meadow);
	expect(plants.size).toBeGreaterThan(500);
	for (const [key, y] of plants) {
		const [x, z] = key.split(',').map(Number);
		expect(blockAt(world, x, y - 1, z)).toBe(GRASS);
	}
	const tree = [...world.objects.values()].find((o) => o.defId === 'tree')!;
	expect(plants.has(`${tree.at[0]},${tree.at[2]}`)).toBe(false);
});

it('is gone where something is built, and comes back with ↶', () => {
	const { world, meadow } = island();
	const before = grown(meadow);
	const free = [...before].filter(([key]) => {
		const [x, z] = key.split(',').map(Number);
		return x > 28 && x < 40 && z > 24 && z < 40;
	});
	const [[key, y], [other]] = free;
	const [x, z] = key.split(',').map(Number);
	expect(apply(world, { t: 'placeBlock', at: [x, y, z], block: 1 }).ok).toBe(true);
	const after = go(world, meadow);
	expect([after.has(key), after.has(other)]).toEqual([false, true]);
	apply(world, { t: 'undo' });
	expect(go(world, meadow)).toEqual(before);
});

it('makes room for a thing, also where it is moved to', () => {
	const { world, meadow } = island();
	const before = grown(meadow);
	const [tree] = [...world.objects.values()].filter((o) => o.defId === 'tree');
	const [key, y] = [...before][Math.floor(before.size / 2)];
	const [x, z] = key.split(',').map(Number);
	world.objects.set(tree.id, { ...tree, at: [x, y, z] });
	meadow.changed([{ t: 'objectChanged', id: tree.id }]);
	meadow.update(1);
	expect(grown(meadow).has(key)).toBe(false);
	world.objects.set(tree.id, tree);
	meadow.changed([{ t: 'objectChanged', id: tree.id }]);
	meadow.update(1);
	expect(grown(meadow)).toEqual(before);
});

it('is mown where a race is run, and as it was after it', () => {
	const { world, meadow } = island();
	const before = grown(meadow);
	startRace(world, 'p1', 'tower', 0);
	const { at, game } = world.race!;
	const inside = [...go(world, meadow).keys()].filter((key) => {
		const [x, z] = key.split(',').map((v, i) => Number(v) - at[i * 2]);
		return x >= 0 && z >= 0 && x < widthOf(game) && z < game.depth;
	});
	expect(inside).toEqual([]);
	endRace(world);
	expect(go(world, meadow)).toEqual(before);
});
