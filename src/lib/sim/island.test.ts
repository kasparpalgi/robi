import { describe, expect, it } from 'vitest';
import { fits } from './collide.ts';
import { createWorld } from './island.ts';
import { hashWorld } from './serialize.ts';
import { GRASS, SAND, SIZE, WATER, blockAt, isSolid } from './world.ts';
import { p1 } from './testing.ts';

const world = createWorld(2026);
const top = (x: number, z: number) => {
	for (let y = SIZE[1] - 1; y >= 0; y--) if (isSolid(blockAt(world, x, y, z))) return y + 1;
	return 0;
};

describe('createWorld', () => {
	it('makes the same island from the same seed, and another from another seed', () => {
		expect(hashWorld(createWorld(2026))).toBe(hashWorld(world));
		expect(hashWorld(createWorld(7))).not.toBe(hashWorld(world));
	});

	it('has a beach, a meadow, a lake, a hill and two forests', () => {
		let water = 0;
		let highest = 0;
		for (let x = 0; x < SIZE[0]; x++)
			for (let z = 0; z < SIZE[2]; z++) {
				highest = Math.max(highest, top(x, z));
				for (let y = 0; y < SIZE[1]; y++) if (blockAt(world, x, y, z) === WATER) water++;
			}
		expect(blockAt(world, 32, 1, 2)).toBe(SAND); // the beach on the south shore
		expect(blockAt(world, 32, 2, 32)).toBe(GRASS); // the meadow in the middle
		expect(water).toBeGreaterThan(50);
		expect(highest).toBe(10);
		const trees = [...world.objects.values()];
		expect(trees.length).toBeGreaterThanOrEqual(12);
		for (const t of trees) {
			expect(t.defId).toBe('tree');
			expect(blockAt(world, t.at[0], t.at[1] - 1, t.at[2])).toBe(GRASS);
			expect(fits(world, t)).toBe(true);
		}
	});

	it('has a cave: open space at the meadow level under the hill', () => {
		let roofed = 0;
		for (let x = 0; x < SIZE[0]; x++)
			for (let z = 0; z < SIZE[2]; z++)
				if (!isSolid(blockAt(world, x, 3, z)) && top(x, z) > 6) roofed++;
		expect(roofed).toBeGreaterThanOrEqual(25); // the 5 × 5 room, and the tunnel's inner end
	});

	it('puts the player on the meadow, with no events left over', () => {
		const [x, y, z] = p1(world).pos;
		expect(blockAt(world, Math.floor(x), y - 1, Math.floor(z))).toBe(GRASS);
		expect(world.events).toEqual([]);
		expect(world.undo).toEqual([]);
	});
});
