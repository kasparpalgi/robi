import { describe, expect, it } from 'vitest';
import { apply } from '../commands.ts';
import { flatWorld } from '../testing.ts';
import { WATER, index } from '../world.ts';
import { findSite, planAt, siteOf } from './site.ts';
import { checkSite } from './validate.ts';

describe('a site for a build', () => {
	it('is the nearest free spot, clear of the avatar', () => {
		const world = flatWorld(); // the avatar stands in cell 32, 1, 32
		const cell = findSite(world, 'house', [32, 1, 32])!;
		const { plan } = planAt(world, 'house', cell)!;
		expect(checkSite(world, plan)).toBeNull();
		const { min, max } = plan.box;
		expect(32 >= min[0] - 1 && 32 <= max[0] && 32 >= min[2] - 1 && 32 <= max[2]).toBe(false);
		expect(Math.max(Math.abs(cell[0] - 32), Math.abs(cell[2] - 32))).toBeLessThanOrEqual(5);
		// A block in the way moves it somewhere else.
		apply(world, { t: 'placeBlock', at: [min[0], 1, min[2]], block: 1 }); // a corner of its wall
		expect(findSite(world, 'house', [32, 1, 32])).not.toEqual(cell);
	});

	it('is none for a blueprint that does not exist', () => {
		expect(findSite(flatWorld(), 'spaceship', [32, 1, 32])).toBeNull();
	});

	it('puts the middle of the build on the spot, so a fence goes round a coop', () => {
		const world = flatWorld();
		apply(world, { t: 'placeObject', def: 'coop', at: [20, 1, 20], rot: 0, size: 'M', colors: [] });
		expect(findSite(world, 'fenceRing', [20, 1, 20])).toEqual([20, 1, 20]);
		const { min, max } = planAt(world, 'fenceRing', [20, 1, 20])!.plan.box;
		expect([min, max]).toEqual([
			[16, 1, 16],
			[24, 3, 24]
		]);
	});

	it('is on top of the water, not under it', () => {
		const world = flatWorld();
		world.blocks[index(20, 1, 20)] = WATER;
		expect(planAt(world, 'bridge', [20, 1, 20])!.at).toEqual([16, 2, 19]);
	});

	it('has the builder and the pile in front', () => {
		expect(siteOf({ min: [10, 1, 10], max: [16, 5, 14] })).toEqual({
			stand: [10, 1, 15],
			pile: [12, 1, 15]
		});
	});
});
