import { describe, expect, it } from 'vitest';
import { createRng } from './rng.ts';

describe('createRng', () => {
	it('gives the same numbers for the same seed, and others for another', () => {
		const draw = (seed: number) => Array.from({ length: 5 }, createRng(seed).next);
		expect(draw(42)).toEqual(draw(42));
		expect(draw(42)).not.toEqual(draw(43));
	});

	it('stays in range', () => {
		const rng = createRng(1);
		const ints = new Set(Array.from({ length: 500 }, () => rng.int(-2, 2)));
		expect([...ints].sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2]);
		for (let i = 0; i < 500; i++) {
			const n = rng.next();
			expect(n >= 0 && n < 1).toBe(true);
		}
		expect(['a', 'b']).toContain(rng.pick(['a', 'b']));
		expect(rng.chance(0)).toBe(false);
		expect(rng.chance(1)).toBe(true);
	});
});
