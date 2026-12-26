import { describe, expect, it } from 'vitest';
import { WIDEST } from '../collide.ts';
import { COLORS } from '../world.ts';
import { CATEGORIES, catalog, defOf, inCategory } from './index.ts';

const defs = Object.values(catalog);

describe('the catalogue', () => {
	it('has 31 objects in 6 categories, each with at least one, and hides the rest', () => {
		expect(defs.filter((d) => !d.hidden)).toHaveLength(31);
		const hidden = ['station', 'chest', 'letter', 'ship', 'sled'];
		expect(defs.filter((d) => d.hidden).map((d) => d.id)).toEqual(hidden);
		expect(CATEGORIES).toHaveLength(6);
		for (const c of CATEGORIES) expect(inCategory(c).length).toBeGreaterThan(0);
		expect(CATEGORIES.map((c) => inCategory(c).length)).toEqual([5, 5, 5, 8, 5, 3]);
	});

	it('finds its own ids and nothing else', () => {
		expect(defOf('slide')?.nameEt).toBe('Liumägi');
		expect(defOf('constructor')).toBeUndefined();
		expect(defOf('nope')).toBeUndefined();
	});

	it.each(defs.map((d) => [d.id, d] as const))('%s is well formed', (_, d) => {
		expect(d.nameEt).toMatch(/^\p{Lu}/u);
		expect(d.voiceId).toBe(`obj.${d.id}`);
		expect(d.colorSlots).toBe(d.colors.length);
		expect(d.colors.every((c) => Number.isInteger(c) && c >= 0 && c < COLORS)).toBe(true);
		expect(d.sizes).toContain('M');
		expect(d.parts.length).toBeGreaterThan(0);
		const [fx, fy, fz] = d.footprint;
		expect(Math.max(fx, fz)).toBeLessThanOrEqual(WIDEST);
		for (const p of d.parts) {
			if (p.slot !== undefined) expect(p.slot).toBeLessThan(d.colorSlots);
			else expect(p.hex).toBeGreaterThan(0xff);
			const lies = Math.abs(p.rot?.[2] ?? 0) === Math.PI / 2; // a wheel, or a cone that has fallen
			const [w, h] = lies ? [p.size[1], p.size[0]] : p.size;
			// A part may poke out of the footprint a little (a crown, an open gate), never far.
			expect(p.at[0] - w / 2).toBeGreaterThanOrEqual(-0.35);
			expect(p.at[0] + w / 2).toBeLessThanOrEqual(fx + 0.35);
			expect(p.at[2] - p.size[2] / 2).toBeGreaterThanOrEqual(-0.35);
			expect(p.at[2] + p.size[2] / 2).toBeLessThanOrEqual(fz + 0.35);
			expect(p.at[1] - h / 2).toBeGreaterThanOrEqual(-0.03);
			expect(p.at[1] + h / 2).toBeLessThanOrEqual(fy + 0.01);
		}
		for (const [x0, y0, z0, x1, y1, z1] of [...(d.boxes ?? []), ...(d.shut ?? [])]) {
			expect(Math.min(x0, y0, z0)).toBeGreaterThanOrEqual(0);
			expect(x1).toBeLessThanOrEqual(fx);
			expect(y1).toBeLessThanOrEqual(fy);
			expect(z1).toBeLessThanOrEqual(fz);
			expect(x0 < x1 && y0 < y1 && z0 < z1).toBe(true);
		}
	});

	it('has a seat for every ride, and a way out of a slide', () => {
		for (const d of defs)
			if (['slideAvatar', 'swingAvatar', 'trampoline', 'nap'].includes(d.tap))
				expect(d.seat, d.id).toBeDefined();
		expect(catalog.slide.exit).toBeDefined();
	});

	it('lets only trees, flowers, balloons, rockets, pools and snowmen change size', () => {
		const sized = defs.filter((d) => d.sizes.length > 1).map((d) => d.id);
		expect(sized.sort()).toEqual(['balloon', 'flower', 'pool', 'rocket', 'snowman', 'tree']);
	});

	it('gives the car, boat and flag a second colour', () => {
		for (const id of ['car', 'boat', 'flag']) expect(catalog[id].colorSlots).toBe(2);
	});
});
