import { describe, expect, it } from 'vitest';
import { flatWorld, p1 } from '#lib/sim/testing.ts';
import { apply } from '#lib/sim/commands.ts';
import { actionOf } from './action.ts';
import { createKeys } from './keys.ts';
import { readPads } from './pads.ts';

// Who holds what: the keyboard, the controllers, and what ✋ means.

function keyboard(two: boolean) {
	const target = new EventTarget();
	const on = { two, off: false };
	const keys = createKeys(
		() => on.off,
		() => on.two,
		target as unknown as Window
	);
	const send = (type: string, code: string, more = {}) => {
		const e = Object.assign(new Event(type, { cancelable: true }), { code, ...more });
		target.dispatchEvent(e);
		return e.defaultPrevented;
	};
	return { on, keys, press: (code: string, more = {}) => send('keydown', code, more), send };
}

describe('the keyboard', () => {
	it('has the arrow keys on one side and WASD on the other, at the same time', () => {
		const { keys, press, send } = keyboard(true);
		for (const code of ['ArrowUp', 'ArrowRight', 'Space', 'KeyS', 'KeyA', 'KeyE']) press(code);
		expect(keys.right()).toEqual({ x: 1, y: 1, jump: true, hand: false });
		expect(keys.left()).toEqual({ x: -1, y: -1, jump: false, hand: true });
		send('keyup', 'KeyS');
		press('KeyQ');
		press('Enter');
		expect(keys.left()).toEqual({ x: -1, y: 0, jump: true, hand: true });
		expect(keys.right().hand).toBe(true);
	});

	it('leaves Enter, Q and E to the browser while one plays alone', () => {
		const { on, keys, press } = keyboard(false);
		for (const code of ['Enter', 'KeyQ', 'KeyE']) expect(press(code)).toBe(false);
		expect([keys.right().hand, keys.left().hand, keys.left().jump]).toEqual([false, false, false]);
		expect(press('KeyW')).toBe(true);
		on.two = true;
		expect(press('Enter')).toBe(true);
	});

	it('holds nothing while the child writes, after the window has lost the keys, and with Ctrl', () => {
		const { on, keys, press, send } = keyboard(true);
		press('ArrowUp', { ctrlKey: true });
		expect(keys.right().y).toBe(0);
		press('ArrowUp');
		send('blur', '');
		expect(keys.right().y).toBe(0);
		press('KeyW');
		on.off = true;
		expect(keys.left().y).toBe(0);
		on.off = false;
		expect(keys.left().y).toBe(0);
	});
});

describe('the controllers', () => {
	const pad = (axes: number[], down: number[] = [], more = {}) => ({
		connected: true,
		mapping: 'standard' as const,
		axes,
		buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i) })),
		...more
	});

	it('walk with the stick or the cross, and turn with the other stick', () => {
		const [one, two] = readPads([pad([0, -1, 1, 0]), null, pad([0, 0, 0, 0], [0, 2, 15])]);
		expect(one).toMatchObject({ x: 0, y: 1, jump: false, hand: false, look: { x: 1 } });
		expect(two).toMatchObject({ x: 1, y: 0, jump: true, hand: true });
	});

	it('stand still when the stick only trembles, and walk slowly when it is pushed a little', () => {
		const [rest, little] = readPads([pad([0.1, -0.12, 0, 0]), pad([0.6, 0, 0, 0])]);
		expect([rest.x, rest.y]).toEqual([0, 0]);
		expect(little.x).toBeCloseTo(0.5);
	});

	it('are only those whose buttons the browser knows', () => {
		expect(
			readPads([pad([1, 1], [], { mapping: '' }), pad([1, 1], [], { connected: false })])
		).toEqual([]);
	});
});

describe('✋', () => {
	it('taps the nearest thing within reach, gets out of a car, and does nothing far from everything', () => {
		const w = flatWorld();
		expect(actionOf(w, 'p1')).toBeNull();
		const [x, y, z] = p1(w).pos.map(Math.floor);
		const at = [x + 2, y, z] as [number, number, number];
		const placed = apply(w, { t: 'placeObject', def: 'car', at, rot: 0, size: 'M', colors: [] });
		expect(placed.ok).toBe(true);
		const [car] = [...w.objects.values()].filter((o) => o.defId === 'car');
		expect(actionOf(w, 'p1')).toEqual({ t: 'tapObject', id: car.id });
		expect(apply(w, actionOf(w, 'p1')!).ok).toBe(true);
		expect(p1(w).seat?.wheel).toBe(true);
		expect(actionOf(w, 'p1')).toEqual({ t: 'getOut' });
	});

	it('kicks in football and runs after somebody in tag', () => {
		const w = flatWorld();
		w.match = {} as typeof w.match;
		expect(actionOf(w, 'p1')).toEqual({ t: 'kick' });
		w.match = null;
		w.tag = {} as typeof w.tag;
		expect(actionOf(w, 'p1')).toEqual({ t: 'chase' });
	});
});
