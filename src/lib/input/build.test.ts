import { describe, expect, it } from 'vitest';
import { apply } from '#lib/sim/commands.ts';
import { emptyWorld, blockAt, buildingBlock } from '#lib/sim/world.ts';
import type { Hit } from '#lib/render/picking.ts';
import { buildCommand, inReach, targetCell } from './build.ts';

const hit: Hit = { dist: 1, block: [10, 5, 10], normal: [0, 1, 0] };

describe('build taps', () => {
	it('places on the face that was hit and erases the block itself', () => {
		expect(targetCell(hit, false)).toEqual([10, 6, 10]);
		expect(targetCell(hit, true)).toEqual([10, 5, 10]);
	});
	it('keeps the bottom layer and the grid edge', () => {
		expect(targetCell({ ...hit, block: [10, 0, 10] }, true)).toBeNull();
		expect(targetCell({ ...hit, block: [63, 5, 10], normal: [1, 0, 0] }, false)).toBeNull();
	});
	it('reaches 8 blocks from the avatar', () => {
		const w = emptyWorld(1); // the avatar stands at 32.5, 30, 32.5
		expect(inReach(w, [32, 30, 38])).toBe(true);
		expect(inReach(w, [32, 30, 45])).toBe(false);
	});
	it('places and erases through the sim, and undo goes back in order', () => {
		const w = emptyWorld(1);
		const at = [5, 5, 5] as [number, number, number];
		expect(apply(w, buildCommand(at, false, 3, 2)).ok).toBe(true);
		expect(blockAt(w, 5, 5, 5)).toBe(buildingBlock(3, 2));
		apply(w, buildCommand(at, true, 0, 0));
		expect(blockAt(w, 5, 5, 5)).toBe(0);
		apply(w, { t: 'undo' });
		expect(blockAt(w, 5, 5, 5)).toBe(buildingBlock(3, 2));
		apply(w, { t: 'undo' });
		expect(blockAt(w, 5, 5, 5)).toBe(0);
	});
});
