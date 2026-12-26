import { describe, expect, it } from 'vitest';
import type { Vec3 } from '#lib/shared/save.ts';
import { apply } from './commands.ts';
import { createWorld } from './island.ts';
import { cellOf } from './path.ts';
import { createRng } from './rng.ts';
import { flatWorld, p1 } from './testing.ts';
import { tick } from './tick.ts';
import { AIR, ROCK, index, type World } from './world.ts';

const pile = (w: World, x: number, z: number, from: number, h: number) => {
	for (let y = from; y < from + h; y++) w.blocks[index(x, y, z)] = ROCK;
};
/** A tap on the ground, and where the child is when it has walked. */
function tapped(w: World, at: Vec3): Vec3 {
	expect(apply(w, { t: 'walkTo', at }).ok).toBe(true);
	return walked(w);
}
function walked(w: World): Vec3 {
	for (let i = 0; i < 600 && p1(w).target; i++) tick(w);
	for (let i = 0; i < 40; i++) tick(w); // it lands
	return cellOf(p1(w).pos);
}

describe('a tap on the ground', () => {
	it('walks off a tower of 6 blocks, near and far', () => {
		for (const at of [
			[33, 1, 32],
			[33, 1, 33],
			[45, 1, 20]
		] as Vec3[]) {
			const w = flatWorld();
			pile(w, 32, 32, 1, 6); // under the feet: it climbs out
			for (let i = 0; i < 20; i++) tick(w);
			expect(cellOf(p1(w).pos)).toEqual([32, 7, 32]);
			expect(tapped(w, at)).toEqual(at);
		}
	});

	it('takes the stairs when there are any', () => {
		const w = flatWorld();
		for (let i = 0; i < 6; i++) pile(w, 32, 32 + i, 1, 6 - i);
		p1(w).pos = [32.5, 7, 32.5];
		apply(w, { t: 'walkTo', at: [30, 1, 32] });
		const { path } = p1(w);
		expect(path.at(-1)).toEqual([30, 1, 32]);
		expect(path.every(([, y], i) => (path[i - 1]?.[1] ?? 7) - y <= 1)).toBe(true);
	});

	it('does not drop the child into a hole it could not walk out of', () => {
		const w = createWorld(1);
		for (const y of [1, 2]) w.blocks[index(35, y, 32)] = AIR;
		expect(tapped(w, [35, 1, 32])[1]).toBe(3);
	});

	it('falls straight down, and not onto the roof that its way goes under', () => {
		const w = flatWorld();
		pile(w, 32, 32, 1, 6);
		for (let x = 34; x <= 38; x++) for (let z = 28; z <= 36; z++) pile(w, x, z, 4, 1);
		p1(w).pos = [32.5, 7, 32.5];
		expect(tapped(w, [36, 1, 32])).toEqual([36, 1, 32]);
	});

	it('gets where the path leads, between piles of any height', () => {
		const rng = createRng(56);
		let there = 0;
		for (let run = 0; run < 12; run++) {
			const w = flatWorld();
			for (let x = 29; x <= 35; x++)
				for (let z = 29; z <= 35; z++) if (rng.chance(0.5)) pile(w, x, z, 1, rng.int(1, 7));
			pile(w, 32, 32, 1, 8);
			p1(w).pos = [32.5, 9, 32.5];
			const at: Vec3 = [rng.int(24, 40), 1, rng.pick([26, 38])];
			apply(w, { t: 'walkTo', at });
			const end = p1(w).target;
			expect(walked(w), `run ${run}`).toEqual(end);
			if (String(end) === String(at)) there++;
		}
		expect(there).toBeGreaterThan(9); // the piles shut the others in
	});
});
