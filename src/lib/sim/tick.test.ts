import { describe, expect, it } from 'vitest';
import { apply } from './commands.ts';
import { TICKS_PER_DAY, TICK_SECONDS, clockOf, step, timeOf } from './tick.ts';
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
		expect(w.player.pos[0]).toBeCloseTo(36.5, 9);
		expect(w.player.pos[2]).toBeCloseTo(32.5, 9);
		expect(seconds).toBeCloseTo(1, 6);
	});

	it('stops when something is put in the way of the path', () => {
		const w = flatWorld();
		apply(w, { t: 'walkTo', at: [40, 1, 32] });
		w.blocks[index(35, 1, 32)] = w.blocks[index(35, 2, 32)] = ROCK;
		for (let i = 0; i < 40 && w.player.target; i++) step(w, 0.05);
		expect(w.player.target).toBeNull();
		expect(w.player.path).toEqual([]);
		expect(w.player.pos[0]).toBeCloseTo(34.7, 6);
	});

	it('walks round a wall to a spot behind it', () => {
		const w = flatWorld();
		for (let z = 28; z <= 36; z++) w.blocks[index(35, 1, z)] = w.blocks[index(35, 2, z)] = ROCK;
		apply(w, { t: 'walkTo', at: [38, 1, 32] });
		for (let i = 0; i < 400 && w.player.target; i++) step(w, 0.05);
		expect(w.player.pos[0]).toBeCloseTo(38.5, 6);
		expect(w.player.pos[2]).toBeCloseTo(32.5, 6);
	});

	it('walks up a one-block step and down again', () => {
		const w = flatWorld();
		w.blocks[index(34, 1, 32)] = ROCK;
		apply(w, { t: 'walkTo', at: [34, 2, 32] });
		for (let i = 0; i < 100 && w.player.target; i++) step(w, 0.05);
		expect(w.player.pos[1]).toBe(2);
		apply(w, { t: 'walkTo', at: [37, 1, 32] });
		for (let i = 0; i < 100 && w.player.target; i++) step(w, 0.05);
		expect(w.player.pos[1]).toBe(1);
		expect(w.player.pos[0]).toBeCloseTo(37.5, 6);
	});
});

describe('steering', () => {
	it('walks the way the keys point at the same speed in every direction, and stops when they let go', () => {
		const w = flatWorld();
		apply(w, { t: 'steer', x: 3, z: 3, jump: false }); // longer than 1: kept to 1
		for (let i = 0; i < 20; i++) step(w, 0.05);
		expect(Math.hypot(w.player.pos[0] - 32.5, w.player.pos[2] - 32.5)).toBeCloseTo(4, 6);
		apply(w, { t: 'steer', x: 0, z: 0, jump: false });
		const at = [...w.player.pos];
		step(w, 0.5);
		expect(w.player.pos).toEqual(at);
	});

	it('walks slower with a half-pushed stick and takes over from a tap', () => {
		const w = flatWorld();
		apply(w, { t: 'walkTo', at: [40, 1, 32] });
		apply(w, { t: 'steer', x: 0, z: -0.5, jump: false });
		for (let i = 0; i < 20; i++) step(w, 0.05);
		expect(w.player.pos[2]).toBeCloseTo(30.5, 6);
		expect(w.player.pos[0]).toBe(32.5);
		expect(w.player.target).toBeNull();
	});

	it('jumps once a block up, only from the ground', () => {
		const w = flatWorld();
		step(w, 0.1); // settle on the ground
		apply(w, { t: 'steer', x: 0, z: 0, jump: true });
		let top = 0;
		for (let i = 0; i < 20; i++) {
			step(w, 0.05);
			top = Math.max(top, w.player.pos[1]);
		}
		expect(top).toBeGreaterThan(2);
		expect(top).toBeLessThan(2.5);
		expect(w.player.pos[1]).toBe(1); // landed, and did not jump again by itself
	});
});

it('a tap to walk while the avatar is in the air works once it lands', () => {
	const w = flatWorld();
	w.player.pos = [32.5, 5.4, 32.5]; // falling from a trampoline
	expect(apply(w, { t: 'walkTo', at: [36, 1, 32] }).ok).toBe(true);
	for (let i = 0; i < 100; i++) step(w, TICK_SECONDS);
	expect(w.player.pos).toEqual([36.5, 1, 32.5]);
});
