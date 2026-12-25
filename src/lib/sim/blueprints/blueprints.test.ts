import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import type { Rot } from '#lib/shared/save.ts';
import { defOf } from '../catalog/index.ts';
import { objectBox } from '../collide.ts';
import { checkSite } from '../robots/validate.ts';
import { flatWorld } from '../testing.ts';
import { SIZE, isBlock } from '../world.ts';
import { anchors, blueprints, expand, type Plan } from './index.ts';

/** Every parameter at its smallest, or at its largest. */
function extreme(id: string, end: 'min' | 'max'): Record<string, unknown> {
	const shape = blueprints[id].params.shape as Record<string, z.ZodDefault>;
	return Object.fromEntries(
		Object.entries(shape).map(([k, field]) => {
			const inner = field.unwrap() as unknown as {
				minValue?: number;
				maxValue?: number;
				options?: string[];
			};
			if (inner.options) return [k, end === 'min' ? inner.options[0] : inner.options.at(-1)];
			return [k, end === 'min' ? inner.minValue : inner.maxValue];
		})
	);
}
const ids = Object.keys(blueprints);
const plan = (id: string, p: unknown) => expand(id, p, [0, 0, 0]) as Plan;

describe('blueprints', () => {
	it('are the thirteen ready-made structures', () => {
		expect(ids).toEqual([
			'house',
			'treehouse',
			'tower',
			'bridge',
			'pool',
			'slideTower',
			'fenceRing',
			'animalPen',
			'castle',
			'path',
			'ramp',
			'cones',
			'puddle'
		]);
	});

	it.each(ids.flatMap((id) => [[id, 'min'] as const, [id, 'max'] as const]))(
		'%s at its %s parameters stays inside the world',
		(id, end) => {
			const p = plan(id, extreme(id, end));
			expect(p.blocks.length + p.objects.length).toBeGreaterThan(0);
			expect(p.blocks.length + p.objects.length).toBeLessThanOrEqual(2000);
			for (let i = 0; i < 3; i++) {
				expect(p.box.min[i]).toBeGreaterThanOrEqual(0);
				expect(p.box.max[i]).toBeLessThanOrEqual(SIZE[i]);
			}
			for (const [, b] of p.blocks) expect(isBlock(b)).toBe(true);
			// Objects are from the catalogue and sit in cells the blocks leave free.
			const cells = new Set(p.blocks.map(([c]) => c.join()));
			for (const o of p.objects) {
				expect(defOf(o.defId)).toBeDefined();
				const { min, max } = objectBox({ ...o, id: '' });
				for (let y = min[1]; y < max[1]; y++)
					for (let z = min[2]; z < max[2]; z++)
						for (let x = min[0]; x < max[0]; x++) expect(cells.has(`${x},${y},${z}`)).toBe(false);
			}
		}
	);

	it.each(ids)('%s builds from the bottom row up', (id) => {
		const ys = plan(id, {}).blocks.map(([c]) => c[1]);
		expect(ys).toEqual(ys.toSorted((a, b) => a - b));
	});

	it.each(ids)('%s with its defaults fits on an empty meadow', (id) => {
		const p = expand(id, {}, [8, 1, 8]) as Plan;
		expect(checkSite(flatWorld(), p)).toBeNull();
	});

	it.each(ids)('%s keeps its pieces when it turns', (id) => {
		const [start, quarter, , back] = ([0, 1, 2, 3] as Rot[]).map(
			(rot) => expand(id, {}, [8, 1, 8], rot) as Plan
		);
		const size = ({ box: { min, max } }: Plan) => max.map((v, i) => v - min[i]);
		const [w, h, d] = size(start);
		for (const p of [quarter, back]) {
			expect(size(p)).toEqual([d, h, w]);
			expect(p.box.min).toEqual(start.box.min);
			expect(p.blocks).toHaveLength(start.blocks.length);
			expect(new Set(p.blocks.map(([c]) => c.join())).size).toBe(p.blocks.length);
			expect(checkSite(flatWorld(), p)).toBeNull();
		}
	});

	it('turns the way objects do: the front of a house looks west after one turn', () => {
		const door = (rot: Rot) =>
			(expand('house', {}, [0, 0, 0], rot) as Plan).objects.find((o) => o.defId === 'door')!;
		expect(door(0)).toMatchObject({ at: [3, 0, 5], rot: 0 });
		expect(door(1)).toMatchObject({ at: [0, 0, 3], rot: 1 });
		expect(door(2)).toMatchObject({ at: [2, 0, 0], rot: 2 });
	});

	it('moves the build to where it goes', () => {
		const p = expand('path', { length: 3, width: 1 }, [10, 1, 20]) as Plan;
		expect(p.blocks.map(([c]) => c)).toEqual([
			[10, 1, 20],
			[11, 1, 20],
			[12, 1, 20]
		]);
		expect(p.box).toEqual({ min: [10, 1, 20], max: [13, 2, 21] });
		const z = expand('path', { length: 3, width: 1, dir: 'z' }, [0, 0, 0]) as Plan;
		expect(z.box.max).toEqual([1, 1, 3]);
	});

	it('refuses an unknown blueprint and parameters out of range', () => {
		expect(expand('spaceship', {}, [0, 0, 0])).toBe('unknownTemplate');
		expect(expand('constructor', {}, [0, 0, 0])).toBe('unknownTemplate');
		expect(expand('house', { w: 50 }, [0, 0, 0])).toBe('badParams');
		expect(expand('house', { floors: 1.5 }, [0, 0, 0])).toBe('badParams');
		expect(expand('treehouse', { size: 'XL' }, [0, 0, 0])).toBe('badParams');
	});

	it('gives anchors on each side and on top', () => {
		const a = anchors({ min: [10, 3, 10], max: [16, 9, 14] });
		expect(a).toEqual({
			north: [13, 3, 9],
			south: [13, 3, 14],
			west: [9, 3, 12],
			east: [16, 3, 12],
			top: [13, 9, 12]
		});
	});
});
