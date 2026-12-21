import { describe, expect, it } from 'vitest';
import { expand, type Plan } from '../blueprints/index.ts';
import { apply } from '../commands.ts';
import { flatWorld } from '../testing.ts';
import { findSite, siteOf } from './site.ts';
import { checkSite } from './validate.ts';

describe('a site for a build', () => {
	it('is the nearest free spot, clear of the avatar', () => {
		const world = flatWorld(); // the avatar stands in cell 32, 1, 32
		const at = findSite(world, 'house', {}, [32, 1, 32])!;
		const plan = expand('house', {}, at) as Plan;
		expect(checkSite(world, plan)).toBeNull();
		const { min, max } = plan.box;
		expect(32 >= min[0] - 1 && 32 <= max[0] && 32 >= min[2] - 1 && 32 <= max[2]).toBe(false);
		expect(Math.max(Math.abs(at[0] - 32), Math.abs(at[2] - 32))).toBeLessThanOrEqual(8);
		// A block in the way moves it somewhere else.
		apply(world, { t: 'placeBlock', at: [at[0], 1, at[2]], block: 1 }); // a corner of its wall
		expect(findSite(world, 'house', {}, [32, 1, 32])).not.toEqual(at);
	});

	it('is none for a blueprint that does not exist', () => {
		expect(findSite(flatWorld(), 'spaceship', {}, [32, 1, 32])).toBeNull();
	});

	it('has the builder and the pile in front', () => {
		expect(siteOf({ min: [10, 1, 10], max: [16, 5, 14] })).toEqual({
			stand: [10, 1, 15],
			pile: [12, 1, 15]
		});
	});
});
