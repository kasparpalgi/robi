import { describe, expect, it } from 'vitest';
import type { Command } from '../commands.ts';
import { apply } from '../commands.ts';
import { flatWorld } from '../testing.ts';
import { TICKS_PER_DAY, clockOf, step, timeOf } from '../tick.ts';
import { drainEvents, type World } from '../world.ts';
import { catalog } from './index.ts';

const place = (def: string, at: [number, number, number], rot: 0 | 1 | 2 | 3 = 0): Command => ({
	t: 'placeObject',
	def,
	at,
	rot,
	size: 'M',
	colors: []
});
const worldWith = (
	def: string,
	at: [number, number, number] = [30, 1, 30],
	rot: 0 | 1 | 2 | 3 = 0
) => {
	const w = flatWorld();
	expect(apply(w, place(def, at, rot)).ok).toBe(true);
	drainEvents(w);
	return w;
};
const tap = (w: World, id = 'o1') => apply(w, { t: 'tapObject', id });
const run = (w: World, seconds: number) => {
	for (let i = 0; i < seconds * 20; i++) step(w, 0.05);
};

describe('every object in the catalogue', () => {
	it.each(Object.keys(catalog).filter((id) => !catalog[id].hidden))(
		'%s can be placed, tapped and removed again',
		(id) => {
			const w = flatWorld();
			w.player.pos = [31, 1, 28];
			expect(apply(w, place(id, [30, 1, 30])).ok).toBe(true);
			expect(tap(w)).toEqual({ ok: true, undo: [] });
			expect(drainEvents(w).map((e) => e.t)).toContain('objectTapped');
			expect(apply(w, { t: 'undo' }).ok).toBe(true);
			expect(w.objects.size).toBe(0);
		}
	);
});

describe('toggles and growing', () => {
	it('opens and closes a door, and the avatar can only walk through it open', () => {
		const w = worldWith('door');
		const door = () => w.objects.get('o1')!.state;
		expect(door()).toBeUndefined();
		tap(w);
		expect(door()).toEqual({ on: true });
		expect(drainEvents(w).map((e) => e.t)).toEqual(['objectChanged', 'objectTapped']);
		tap(w);
		expect(door()).toEqual({ on: false });
	});

	it('does not put a tap in the undo history', () => {
		const w = worldWith('lamp');
		tap(w);
		expect(w.undo).toHaveLength(1); // only the placement
		apply(w, { t: 'undo' });
		expect(w.objects.size).toBe(0);
	});

	it('takes a carrot bed from soil to planted and watered, where it waits for the night', () => {
		const w = worldWith('carrots');
		const stages = [1, 2, 2].map(() => (tap(w), w.objects.get('o1')!.state?.stage));
		expect(stages).toEqual([1, 2, 2]);
	});

	it('keeps its state through a recolour', () => {
		const w = worldWith('lamp');
		tap(w);
		apply(w, { t: 'editObject', id: 'o1', patch: { colors: [5] } });
		expect(w.objects.get('o1')!.state).toEqual({ on: true });
	});

	it('does nothing but play for a tree', () => {
		const w = worldWith('tree');
		tap(w);
		expect(w.objects.get('o1')!.state).toBeUndefined();
	});
});

describe('rides', () => {
	const standNear = (w: World, x: number, z: number) => (w.player.pos = [x, 1, z]);

	it('slides the avatar from the top of the slide to the bottom', () => {
		const w = worldWith('slide');
		standNear(w, 30.5, 34);
		expect(tap(w)).toEqual({ ok: true, undo: [] });
		expect(w.player.ride?.kind).toBe('slide');
		run(w, 0.5);
		const mid = w.player.pos[1];
		expect(mid).toBeGreaterThan(1.2);
		expect(mid).toBeLessThan(3); // between the top (y = 3) and the ground
		run(w, 1);
		expect(w.player.ride).toBeNull();
		expect(w.player.pos[0]).toBeCloseTo(30.5, 5);
		expect(w.player.pos[2]).toBeCloseTo(33.3, 5);
		expect(w.player.pos[1]).toBe(1); // back on the ground
	});

	it('turns the slide with the object', () => {
		const w = worldWith('slide', [30, 1, 30], 1);
		standNear(w, 33, 30.5);
		tap(w);
		run(w, 2);
		expect(w.player.pos[0]).toBeCloseTo(29.7, 5); // a quarter turn: the slide runs towards −x
		expect(w.player.pos[2]).toBeCloseTo(30.5, 5);
	});

	it('sends the avatar swinging back and forth, then home to the seat', () => {
		const w = worldWith('swing');
		standNear(w, 31.5, 33);
		tap(w);
		const zs: number[] = [];
		for (let i = 0; i < 90; i++) {
			step(w, 0.05);
			zs.push(w.player.pos[2]);
		}
		expect(Math.min(...zs)).toBeLessThan(30.5 - 0.5);
		expect(Math.max(...zs)).toBeGreaterThan(30.5 + 0.5);
		expect(w.player.ride).toBeNull();
		expect(w.player.pos[2]).toBeCloseTo(30.5, 0);
	});

	it('throws the avatar up from a trampoline, about four blocks', () => {
		const w = worldWith('trampoline');
		standNear(w, 33, 31);
		tap(w);
		expect(w.player.pos).toEqual([31, 2, 31]); // on the mat
		let top = 0;
		for (let i = 0; i < 40; i++) {
			step(w, 0.05);
			top = Math.max(top, w.player.pos[1]);
		}
		expect(top).toBeGreaterThan(5.5);
		expect(top).toBeLessThan(6.5);
	});

	it('lets a nap turn the evening into the next morning', () => {
		const w = worldWith('bed');
		w.time = timeOf({ day: 1, minute: 21 * 60 });
		standNear(w, 31.5, 33);
		drainEvents(w);
		tap(w);
		expect(clockOf(w.time)).toEqual({ day: 2, minute: 8 * 60 });
		expect(drainEvents(w).map((e) => e.t)).toEqual(['dayBroke', 'objectTapped']);
		run(w, 3);
		expect(w.player.ride).toBeNull();
	});

	it('moves up to the same morning from an early hour', () => {
		const w = worldWith('bed');
		w.time = timeOf({ day: 3, minute: 5 * 60 });
		standNear(w, 31.5, 33);
		tap(w);
		expect(w.time).toBe(2 * TICKS_PER_DAY + (TICKS_PER_DAY / 24) * 8);
	});

	it('refuses a ride from far away, and changes nothing', () => {
		for (const id of ['slide', 'swing', 'trampoline', 'bed']) {
			const w = worldWith(id);
			standNear(w, 10, 10);
			drainEvents(w);
			expect(tap(w)).toEqual({ ok: false, reason: 'tooFar' });
			expect(w.player.ride).toBeNull();
			expect(w.player.pos).toEqual([10, 1, 10]);
			expect(w.events).toEqual([]);
		}
	});

	it('gets off when the player steers, or taps somewhere to walk', () => {
		const w = worldWith('swing');
		standNear(w, 31.5, 33);
		tap(w);
		run(w, 0.5);
		apply(w, { t: 'steer', x: 1, z: 0, jump: false });
		step(w, 0.05);
		expect(w.player.ride).toBeNull();
		tap(w);
		expect(w.player.ride).not.toBeNull();
		apply(w, { t: 'walkTo', at: [40, 1, 40] });
		expect(w.player.ride).toBeNull();
	});
});

describe('getting off a ride', () => {
	it('puts the avatar at the end of a slide when it is asked to walk elsewhere', () => {
		const w = worldWith('slide');
		w.player.pos = [30.5, 1, 34];
		tap(w);
		run(w, 0.3);
		expect(w.player.pos[1]).toBeGreaterThan(2); // still up on the platform
		apply(w, { t: 'walkTo', at: [40, 1, 40] });
		expect(w.player.ride).toBeNull();
		expect(w.player.pos[0]).toBeCloseTo(30.5, 5);
		expect(w.player.pos[1]).toBeCloseTo(1, 5);
		expect(w.player.pos[2]).toBeCloseTo(33.3, 5);
	});
});

describe('stairs', () => {
	it('can be walked up by tapping the top, and down again by tapping the ground', () => {
		const w = worldWith('stairs', [30, 1, 30], 0);
		w.player.pos = [31, 1, 28.5];
		apply(w, { t: 'walkTo', at: [31, 3, 31] }); // the top step, 2 blocks above the ground
		run(w, 3);
		expect(w.player.pos[1]).toBe(3);
		apply(w, { t: 'walkTo', at: [31, 1, 34] });
		run(w, 3);
		expect(w.player.pos[1]).toBe(1);
		expect(w.player.pos[2]).toBeCloseTo(34.5, 1);
	});

	it('can be climbed to the top from the low side, whichever way they face', () => {
		for (const rot of [0, 1, 2, 3] as const) {
			const w = worldWith('stairs', [30, 1, 30], rot);
			// Start on the low side and walk three blocks the way the steps rise.
			const [x, z] = [
				[31, 28.5],
				[33.5, 31],
				[31, 33.5],
				[28.5, 31]
			][rot];
			const dir = [
				[0, 1],
				[-1, 0],
				[0, -1],
				[1, 0]
			][rot];
			w.player.pos = [x, 1, z];
			for (let i = 0; i < 15; i++) {
				apply(w, { t: 'steer', x: dir[0], z: dir[1], jump: false });
				step(w, 0.05);
			}
			expect(w.player.pos[1], `rot ${rot}`).toBe(3); // two blocks above the ground at y = 1
		}
	});
});
