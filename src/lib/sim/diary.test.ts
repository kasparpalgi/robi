import { describe, expect, it } from 'vitest';
import { apply } from './commands.ts';
import { createDiary, heaps } from './diary.ts';
import { flatWorld } from './testing.ts';
import { buildingBlock } from './world.ts';

describe("today's builds", () => {
	it('puts blocks close together in one heap', () => {
		expect(
			heaps([
				[10, 1, 10],
				[12, 1, 10],
				[12, 2, 10],
				[30, 1, 30]
			])
		).toEqual([
			{ min: [10, 1, 10], max: [13, 3, 11] },
			{ min: [30, 1, 30], max: [31, 2, 31] }
		]);
	});

	it("keeps the robots' builds and the child's blocks that are still there", () => {
		const w = flatWorld();
		const diary = createDiary();
		const block = (x: number) =>
			apply(w, { t: 'placeBlock', at: [x, 1, 20], block: buildingBlock(2, 0) });
		block(20);
		block(40);
		diary.placed([20, 1, 20]);
		diary.placed([40, 1, 20]);
		diary.placed([50, 1, 50]); // erased since
		diary.saw([
			{ t: 'built', min: [20, 1, 20], max: [22, 2, 21], asked: true },
			{ t: 'built', min: [5, 1, 5], max: [7, 3, 7], asked: true }, // taken away again
			{ t: 'blockChanged', at: [1, 1, 1] }
		]);
		apply(w, {
			t: 'placeObject',
			def: 'lamp',
			at: [6, 1, 6],
			rot: 0,
			size: 'M',
			colors: []
		});
		expect(diary.today(w)).toEqual([
			{ min: [20, 1, 20], max: [22, 2, 21] },
			{ min: [5, 1, 5], max: [7, 3, 7] }, // a lamp stands there
			{ min: [20, 1, 20], max: [21, 2, 21] },
			{ min: [40, 1, 20], max: [41, 2, 21] }
		]);
		apply(w, { t: 'undo' });
		expect(diary.today(w)).toHaveLength(3);
	});
});
