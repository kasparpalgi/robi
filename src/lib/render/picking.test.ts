import { describe, expect, it } from 'vitest';
import { castRay, pickCell, pickObject, pickRobot } from './picking.ts';
import { flatWorld } from '#lib/sim/testing.ts';
import { ROCK, index, setObject } from '#lib/sim/world.ts';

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

	it('picks a robot, unless a block or an object is in front of it', () => {
		const w = flatWorld();
		w.robots[0].pos = [12.5, 1, 10.5];
		expect(pickRobot(w, [8.5, 1.5, 10.5], [1, 0, 0])).toBe('kopp');
		expect(pickRobot(w, [8.5, 1.5, 12.5], [1, 0, 0])).toBeNull();
		setObject(w, 'o1', { id: 'o1', defId: 'rock', at: [10, 1, 10], rot: 0, size: 'M', colors: [] });
		expect(pickRobot(w, [8.5, 1.5, 10.5], [1, 0, 0])).toBeNull();
		setObject(w, 'o1', null);
		w.blocks[index(10, 1, 10)] = ROCK;
		expect(pickRobot(w, [8.5, 1.5, 10.5], [1, 0, 0])).toBeNull();
	});

	it('picks the nearest object a ray hits, unless a block is in front of it', () => {
		const w = flatWorld();
		const at = (id: string, x: number, defId = 'rock') =>
			setObject(w, id, { id, defId, at: [x, 1, 10], rot: 0, size: 'M', colors: [] });
		at('o1', 12);
		at('o2', 15);
		expect(pickObject(w, [8.5, 1.5, 10.5], [1, 0, 0])).toBe('o1');
		expect(pickObject(w, [20.5, 1.5, 10.5], [-1, 0, 0])).toBe('o2');
		expect(pickObject(w, [12.5, 6, 10.5], [0, -1, 0])).toBe('o1');
		expect(pickObject(w, [8.5, 1.5, 12.5], [1, 0, 0])).toBeNull(); // passes beside them
		expect(pickObject(w, [8.5, 1.5, 10.5], [-1, 0, 0])).toBeNull(); // looks away
		expect(pickObject(w, [8.5, 1.5, 10.5], [0, 0, 0])).toBeNull();
		w.blocks[index(10, 1, 10)] = ROCK;
		expect(pickObject(w, [8.5, 1.5, 10.5], [1, 0, 0])).toBeNull(); // a wall is in the way
		expect(pickObject(w, [8.5, 6, 10.5], [0, 0, 1])).toBeNull();
		at('o3', 4, 'tree'); // a tree is 3 high: a ray along the ground in z misses at x = 8
		expect(pickObject(w, [4.5, 2.5, 6], [0, 0, 1])).toBe('o3');
	});
});
