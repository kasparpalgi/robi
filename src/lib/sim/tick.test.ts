import { describe, expect, it } from 'vitest';
import { apply } from './commands.ts';
import { TICKS_PER_DAY, clockOf, step, timeOf } from './tick.ts';
import { flatWorld } from './testing.ts';
import { ROCK, drainEvents, index } from './world.ts';

describe('step', () => {
	it('runs 20 ticks a second and keeps the rest for later', () => {
		const w = flatWorld();
		expect(step(w, 0.03)).toBe(0);
		expect(step(w, 0.03)).toBe(1);
		expect(step(w, 0.04)).toBe(1);
		expect(step(w, 5)).toBe(5); // a long pause catches up a quarter of a second, no more
		expect(w.time).toBe(8 * 500 + 7);
	});

	it('makes a day 10 real minutes long, with dawn and dusk events', () => {
		const w = flatWorld();
		for (let s = 0; s < 10 * 60; s += 0.25) step(w, 0.25);
		expect(clockOf(w.time)).toEqual({ day: 2, minute: 8 * 60 });
		expect(drainEvents(w)).toEqual([
			{ t: 'nightFell', day: 1 },
			{ t: 'dayBroke', day: 2 }
		]);
	});

	it('turns ticks into a clock and back', () => {
		for (const time of [0, 1, 4001, TICKS_PER_DAY - 1, 7 * TICKS_PER_DAY + 3333])
			expect(timeOf(clockOf(time))).toBe(time);
		expect(clockOf(TICKS_PER_DAY / 2)).toEqual({ day: 1, minute: 720 });
	});
});

describe('walking', () => {
	it('walks the player to a walkTo spot at 4 blocks a second, and stops there', () => {
		const w = flatWorld();
		apply(w, { t: 'walkTo', at: [36, 1, 32] });
		let seconds = 0;
		while (w.player.target && seconds < 5) seconds += step(w, 0.05) * 0.05;
		expect(w.player.pos).toEqual([36.5, 1, 32.5]);
		expect(seconds).toBeCloseTo(1.05, 1);
	});

	it('stops at whatever is in the way', () => {
		const w = flatWorld();
		w.blocks[index(35, 1, 32)] = w.blocks[index(35, 2, 32)] = ROCK;
		apply(w, { t: 'walkTo', at: [40, 1, 32] });
		for (let i = 0; i < 40 && w.player.target; i++) step(w, 0.05);
		expect(w.player.target).toBeNull();
		expect(w.player.pos[0]).toBeCloseTo(34.7, 6);
	});
});
