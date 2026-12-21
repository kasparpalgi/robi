import { describe, expect, it } from 'vitest';
import type { Vec3 } from '#lib/shared/save.ts';
import { apply } from './commands.ts';
import { createWorld } from './island.ts';
import { wake } from './life.ts';
import { TICK_SECONDS, step } from './tick.ts';
import { DUSK, TICKS_PER_HOUR, blockAt, isSolid, type World } from './world.ts';

const put = (w: World, def: string, at: Vec3) =>
	apply(w, { t: 'placeObject', def, at, rot: 0, size: 'M', colors: [] });
const run = (w: World, ticks: number, each = () => {}) => {
	for (let i = 0; i < ticks; i++) (step(w, TICK_SECONDS), each());
};
const hens = (w: World) => w.animals.filter((a) => a.kind === 'hen');

describe('animals', () => {
	it('chickens wander near their coop on open ground, and go when it goes', () => {
		const w = createWorld(2026);
		wake(w);
		run(w, 21);
		expect(w.animals.map((a) => a.kind)).toEqual(['frog']);
		put(w, 'coop', [30, 3, 20]);
		run(w, 21);
		expect(hens(w)).toHaveLength(2);
		const seen = new Set<string>();
		run(w, 3000, () => {
			for (const h of hens(w)) {
				seen.add(h.pos.map(Math.floor).join());
				expect(Math.hypot(h.pos[0] - 30.5, h.pos[2] - 21.5)).toBeLessThan(6.5);
			}
		});
		expect(seen.size).toBeGreaterThan(8);
		const [x, y, z] = hens(w)[0].pos.map((v) => Math.floor(v + 1e-6));
		expect(isSolid(blockAt(w, x, y, z))).toBe(false);
		apply(w, { t: 'undo' });
		run(w, 21);
		expect(hens(w)).toEqual([]);
	});

	it('a low wall round the coop keeps the chickens in', () => {
		const w = createWorld(2026);
		wake(w);
		put(w, 'coop', [30, 3, 20]);
		for (let i = -2; i <= 3; i++)
			for (const [x, z] of [
				[i, -2],
				[i, 3],
				[-2, i],
				[3, i]
			])
				apply(w, { t: 'placeBlock', at: [30 + x, 3, 20 + z], block: 1 });
		run(w, 4000, () => {
			for (const h of hens(w)) {
				expect(Math.abs(h.pos[0] - 31)).toBeLessThan(2.1);
				expect(Math.abs(h.pos[2] - 21)).toBeLessThan(2.1);
			}
		});
		expect(hens(w)).toHaveLength(2);
	});

	it('sleep at night', () => {
		const w = createWorld(2026);
		wake(w);
		w.time = DUSK * TICKS_PER_HOUR;
		run(w, 40);
		const [frog] = w.animals;
		const at = [...frog.pos];
		run(w, 400);
		expect(frog.pos).toEqual(at);
	});
});
