import { describe, expect, it } from 'vitest';
import { blocked } from '../collide.ts';
import { playerOf } from '../players.ts';
import { p1 } from '../testing.ts';
import { tick } from '../tick.ts';
import { ICE, blockAt, drainEvents, isSolid } from '../world.ts';
import { heightAt } from './isle.ts';
import { HOP, SLED_TICKS, sledAt } from './run.ts';
import { TOP, sledding } from './sled.ts';
import { LEAVE, events, give, home, island, there, until } from './testing.ts';

const SLED = { t: 'sled' } as const;

describe('the sledge run', () => {
	it('goes down all the way, and flies off the ramp', () => {
		const heights = Array.from({ length: SLED_TICKS + 1 }, (_, t) => sledAt(t));
		for (const [t, [x, y, z]] of heights.entries()) {
			expect(y, `tick ${t}`).toBeGreaterThan(heightAt(Math.floor(x), Math.floor(z)) - 0.3); // not in the ground
			if (!t) continue;
			const [ax, ay, az] = heights[t - 1];
			expect(Math.hypot(x - ax, y - ay, z - az)).toBeLessThan(0.75); // smooth: 15 blocks a second at most
			if (t < HOP - 10) expect(y).toBeLessThanOrEqual(ay + 1e-9);
		}
		expect(heights[0][1]).toBeGreaterThan(14);
		expect(Math.max(...heights.slice(HOP).map((v) => v[1]))).toBeGreaterThan(4.5);
		expect(heights.at(-1)![1]).toBe(3);
	});

	it('has nothing in its way, and ends on the frozen lake', () => {
		const w = there();
		for (let t = 0; t <= SLED_TICKS; t++) {
			const [x, y, z] = sledAt(t);
			const box = [x - 0.3, y + 0.6, z - 0.3, x + 0.3, y + 1.8, z + 0.3];
			const [min, max] = [box.slice(0, 3), box.slice(3)] as [number, number, number][];
			const own = ({ id }: { id: string }) => id === 'sled' || id === 'far-ramp';
			expect(blocked(w, { min, max }, own), `tick ${t}`).toBe(false);
		}
		const [x, y, z] = sledAt(SLED_TICKS).map(Math.floor);
		expect(blockAt(w, x, y - 1, z)).toBe(ICE);
	});
});

describe('🛷', () => {
	it('runs up the mountain and slides down, and again', () => {
		const w = there();
		for (let round = 0; round < 2; round++) {
			drainEvents(w);
			expect(give(w, SLED).ok).toBe(true);
			expect(p1(w).target).toEqual(TOP);
			expect(until(w, () => sledding(p1(w)))).toBeLessThan(20 * 20);
			until(w, () => !p1(w).ride);
			expect(events(w, 'sled')).toEqual([
				{ t: 'sled', by: 'p1', hop: false },
				{ t: 'sled', by: 'p1', hop: true }
			]);
			const [x, y, z] = p1(w).pos;
			expect([Math.floor(x), y, Math.floor(z)]).toEqual([41, 3, 48]);
			expect(w.voyage!.sleds).toEqual([]);
		}
		expect(w.voyage!.stars.filter((s) => s.got).length).toBeGreaterThanOrEqual(2); // on its way
	});

	it('a tap somewhere else, or the keys, and it does not go up', () => {
		const w = there();
		give(w, SLED);
		give(w, { t: 'walkTo', at: [28, 3, 47] });
		until(w, () => !p1(w).path.length);
		give(w, SLED);
		give(w, { t: 'steer', x: 1, z: 0, jump: false });
		tick(w);
		give(w, { t: 'steer', x: 0, z: 0, jump: false });
		for (let i = 0; i < 100; i++) tick(w);
		expect(w.voyage!.sleds).toEqual([]);
		expect(p1(w).ride).toBeNull();
	});

	it('nobody gets off on the way down: neither taps nor keys do anything', () => {
		const w = there();
		p1(w).pos = [33.5, 15, 16.5];
		give(w, SLED);
		until(w, () => sledding(p1(w)));
		for (let i = 0; i < 40; i++) tick(w);
		for (const cmd of [
			SLED,
			{ t: 'walkTo', at: TOP },
			{ t: 'tapObject', id: 'far-swing' }
		] as const)
			expect(give(w, cmd)).toEqual({ ok: false, reason: 'riding' });
		give(w, { t: 'steer', x: 1, z: 0, jump: true });
		tick(w);
		expect(p1(w).pos).toEqual(sledAt(p1(w).ride!.t - 1));
		expect(isSolid(blockAt(w, ...(p1(w).pos.map(Math.floor) as [number, number, number])))).toBe(
			false
		);
	});

	it('several go at once, and who sails home on a sledge is home as before', () => {
		const w = island();
		give(w, { t: 'join', look: 1, color: 1 }, 'p2');
		const pos = [...p1(w).pos];
		expect(give(w, SLED)).toEqual({ ok: false, reason: 'notPlaying' });
		there(w);
		for (const by of ['p1', 'p2']) {
			playerOf(w, by).pos = [33.5, 15, 16.5];
			give(w, SLED, by);
		}
		until(w, () => sledding(p1(w)) && sledding(playerOf(w, 'p2')));
		for (let i = 0; i < 30; i++) tick(w);
		give(w, LEAVE);
		expect(p1(w).ride).toBeNull();
		home(w);
		expect(p1(w).pos).toEqual(pos);
	});
});
