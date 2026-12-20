import { describe, expect, it } from 'vitest';
import { castRay, pickCell } from './picking.ts';
import { flatWorld } from '#lib/sim/testing.ts';
import { ROCK, index } from '#lib/sim/world.ts';

describe('picking', () => {
	it('hits the top of the ground from above, at the right distance', () => {
		const w = flatWorld();
		const hit = castRay(w, [10.5, 5.5, 10.5], [0, -1, 0]);
		expect(hit).toEqual({ dist: 4.5, block: [10, 0, 10], normal: [0, 1, 0] });
	});

	it('finds the face that was hit from the side, and along a slant', () => {
		const w = flatWorld();
		w.blocks[index(12, 1, 10)] = ROCK;
		expect(castRay(w, [8.5, 1.5, 10.5], [1, 0, 0])).toEqual({
			dist: 3.5,
			block: [12, 1, 10],
			normal: [-1, 0, 0]
		});
		expect(castRay(w, [0.4, 4.5, 0.6], [1, -1, 1])?.block).toEqual([3, 0, 4]);
		expect(castRay(w, [0.5, 4.5, 0.5], [1, 1, 0])).toBeNull();
		expect(castRay(w, [0, 0, 0], [0, 0, 0])).toBeNull();
	});

	it('picks the cell above the ground, the cell beside a wall, and nothing in the sea', () => {
		const w = flatWorld();
		w.blocks[index(12, 1, 10)] = w.blocks[index(12, 2, 10)] = ROCK;
		// A flat world's floor is at y = 0, so its top cells are y = 1: the "sea floor" the island never offers.
		expect(pickCell(w, [10.5, 5.5, 10.5], [0, -1, 0])).toBeNull();
		w.blocks[index(10, 2, 10)] = ROCK;
		expect(pickCell(w, [10.5, 5.5, 10.5], [0, -1, 0])).toEqual([10, 3, 10]);
		expect(pickCell(w, [8.5, 2.5, 10.5], [1, 0, 0])).toEqual([9, 2, 10]);
		expect(pickCell(w, [10.5, 5.5, 10.5], [0, 1, 0])).toBeNull();
	});
});
