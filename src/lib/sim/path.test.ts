import { describe, expect, it } from 'vitest';
import { cellOf, findPath } from './path.ts';
import { flatWorld } from './testing.ts';
import { ROCK, index } from './world.ts';

const wall = (w: ReturnType<typeof flatWorld>, x: number, z0: number, z1: number, h = 2) => {
	for (let z = z0; z <= z1; z++) for (let y = 1; y <= h; y++) w.blocks[index(x, y, z)] = ROCK;
};

describe('findPath', () => {
	it('goes straight, and diagonally where the ground is open', () => {
		const w = flatWorld();
		expect(findPath(w, [32, 1, 32], [35, 1, 32])).toEqual([
			[33, 1, 32],
			[34, 1, 32],
			[35, 1, 32]
		]);
		expect(findPath(w, [32, 1, 32], [34, 1, 34])).toEqual([
			[33, 1, 33],
			[34, 1, 34]
		]);
		expect(findPath(w, [32, 1, 32], [32, 1, 32])).toEqual([]);
	});

	it('goes round a wall, never through it', () => {
		const w = flatWorld();
		wall(w, 34, 28, 36);
		const path = findPath(w, [32, 1, 32], [36, 1, 32]);
		expect(path.at(-1)).toEqual([36, 1, 32]);
		expect(path.some(([x, , z]) => x === 34 && z >= 28 && z <= 36)).toBe(false);
	});

	it('does not cut across the corner of a block', () => {
		const w = flatWorld();
		wall(w, 33, 32, 32);
		const path = findPath(w, [32, 1, 33], [34, 1, 31]);
		expect(path.at(-1)).toEqual([34, 1, 31]);
		expect(path).not.toContainEqual([33, 1, 32]);
		// the first step may not be the diagonal past the block's corner
		expect(path[0]).not.toEqual([33, 1, 32]);
	});

	it('steps one block up and down, but not two', () => {
		const w = flatWorld();
		w.blocks[index(33, 1, 32)] = ROCK;
		expect(findPath(w, [32, 1, 32], [33, 2, 32])).toEqual([[33, 2, 32]]);
		expect(findPath(w, [33, 2, 32], [32, 1, 32])).toEqual([[32, 1, 32]]);
		w.blocks[index(33, 2, 32)] = ROCK; // now two high
		const path = findPath(w, [32, 1, 32], [33, 3, 32]);
		expect(path.at(-1)).not.toEqual([33, 3, 32]);
	});

	it('ends at the closest reachable cell when the spot is walled in', () => {
		const w = flatWorld();
		for (let x = 38; x <= 42; x++)
			for (let z = 28; z <= 32; z++) {
				if (x === 38 || x === 42 || z === 28 || z === 32) wall(w, x, z, z);
			}
		const path = findPath(w, [32, 1, 40], [40, 1, 30]); // inside the ring
		const [x, y, z] = path.at(-1)!;
		expect([x, y]).toEqual([40, 1]);
		expect(z).toBe(33); // the cell just outside the ring's wall at z 32
	});

	it('avoids objects, and stays inside the grid', () => {
		const w = flatWorld();
		w.objects.set('o1', {
			id: 'o1',
			defId: 'tree',
			at: [33, 1, 32],
			rot: 0,
			size: 'M',
			colors: []
		});
		const path = findPath(w, [32, 1, 32], [34, 1, 32]);
		expect(path).not.toContainEqual([33, 1, 32]);
		expect(path.at(-1)).toEqual([34, 1, 32]);
		const edge = findPath(w, [1, 1, 1], [-3, 1, 1]);
		expect(edge.at(-1)).toEqual([0, 1, 1]);
	});

	it('reads the cell from the feet', () => {
		expect(cellOf([32.5, 1, 32.99])).toEqual([32, 1, 32]);
		expect(cellOf([32.5, 2.9999999, 33.2])).toEqual([32, 3, 33]);
	});
});
