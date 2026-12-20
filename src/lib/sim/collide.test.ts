import { afterEach, describe, expect, it } from 'vitest';
import type { ObjectInstance } from '#lib/shared/save.ts';
import { catalog } from './catalog/index.ts';
import { blocked, fits, moveBody, objectBox, solidBoxes, toWorld, type Body } from './collide.ts';
import { TICK_SECONDS } from './tick.ts';
import { flatWorld } from './testing.ts';
import { ROCK, index, setObject, type World } from './world.ts';

const body = (x: number, y: number, z: number): Body => ({
	pos: [x, y, z],
	vy: 0,
	onGround: false
});
/** Ticks the body for `seconds`, walking at (vx, vz), and returns the highest point it reached. */
function run(w: World, b: Body, seconds: number, vx = 0, vz = 0, jump = false) {
	let top = b.pos[1];
	for (let t = 0; t < seconds / TICK_SECONDS; t++) {
		moveBody(w, b, vx, vz, jump && t === 0, TICK_SECONDS);
		top = Math.max(top, b.pos[1]);
	}
	return top;
}
const tree = (id: string, at: [number, number, number]): ObjectInstance => ({
	id,
	defId: 'tree',
	at,
	rot: 0,
	size: 'M',
	colors: []
});

describe('moveBody', () => {
	it('falls and lands on the ground', () => {
		const b = body(10.5, 6, 10.5);
		run(flatWorld(), b, 1);
		expect(b).toEqual({ pos: [10.5, 1, 10.5], vy: 0, onGround: true });
	});

	it('jumps higher than one block and lower than two', () => {
		const w = flatWorld();
		const b = body(10.5, 1, 10.5);
		run(w, b, 0.1);
		const top = run(w, b, 1, 0, 0, true);
		expect(top).toBeGreaterThan(2);
		expect(top).toBeLessThan(3);
		expect(b.pos[1]).toBe(1);
	});

	it('steps up one block but not two, and stops flush at a wall', () => {
		const w = flatWorld();
		for (let z = 0; z < 64; z++) {
			for (let x = 20; x < 64; x++) w.blocks[index(x, 1, z)] = ROCK; // one block up from x = 20
			w.blocks[index(26, 2, z)] = w.blocks[index(26, 3, z)] = ROCK; // then two up at x = 26
		}
		const b = body(15.5, 1, 10.5);
		run(w, b, 0.1);
		run(w, b, 4, 4, 0);
		expect(b.pos[1]).toBe(2); // on the step
		expect(b.pos[0]).toBeCloseTo(26 - 0.3, 6); // against the two-high wall
	});

	it('is stopped by a tree, and cannot leave the grid', () => {
		const w = flatWorld();
		setObject(w, 'o1', tree('o1', [12, 1, 10]));
		const b = body(10.5, 1, 10.5);
		run(w, b, 2, 4, 0);
		expect(b.pos[0]).toBeCloseTo(11.7, 6);
		run(w, b, 4, -4, -4);
		expect(b.pos[0]).toBeCloseTo(0.3, 6);
		expect(b.pos[2]).toBeCloseTo(0.3, 6);
	});

	it('bumps its head under a low roof', () => {
		const w = flatWorld();
		w.blocks[index(10, 3, 10)] = ROCK; // 2 blocks of space: the jump hits the roof
		const b = body(10.5, 1, 10.5);
		run(w, b, 0.1);
		const top = run(w, b, 1, 0, 0, true);
		expect(top).toBeCloseTo(3 - 1.8, 6);
		expect(b.pos[1]).toBe(1);
	});

	it('climbs out of a block put where it stands', () => {
		const w = flatWorld();
		const b = body(10.5, 1, 10.5);
		w.blocks[index(10, 1, 10)] = ROCK;
		run(w, b, 0.5);
		expect(b.pos[1]).toBe(2);
		expect(b.onGround).toBe(true);
	});
});

describe('objects', () => {
	afterEach(() => {
		delete catalog.bench;
	});

	it('takes its footprint, turned with x and z swapped', () => {
		catalog.bench = { ...catalog.tree, id: 'bench', footprint: [3, 1, 1] };
		const bench: ObjectInstance = { ...tree('o1', [5, 1, 5]), defId: 'bench' };
		expect(objectBox(bench)).toEqual({ min: [5, 1, 5], max: [8, 2, 6] });
		expect(objectBox({ ...bench, rot: 1 })).toEqual({ min: [5, 1, 5], max: [6, 2, 8] });
		expect(objectBox({ ...bench, defId: 'gone' })).toEqual({ min: [5, 1, 5], max: [6, 2, 6] });
	});

	it('fits only inside the grid and away from blocks and other objects', () => {
		const w = flatWorld();
		setObject(w, 'o1', tree('o1', [5, 1, 5]));
		expect(fits(w, tree('o1', [5, 1, 5]))).toBe(true); // itself does not count
		expect(fits(w, tree('o2', [5, 1, 5]))).toBe(false);
		expect(fits(w, tree('o2', [6, 1, 5]))).toBe(true); // touching is fine
		expect(fits(w, tree('o2', [6, 0, 5]))).toBe(false);
		expect(fits(w, tree('o2', [6, 29, 5]))).toBe(true);
		expect(fits(w, tree('o2', [6, 30, 5]))).toBe(false);
		expect(blocked(w, { min: [-0.5, 1, 1], max: [0.5, 2, 2] })).toBe(true);
	});

	it('turns points and solid boxes with the object', () => {
		const slide: ObjectInstance = { ...tree('o1', [10, 1, 20]), defId: 'slide' }; // 1 × 2 × 3
		expect(toWorld(slide, [0.5, 2, 0.5])).toEqual([10.5, 3, 20.5]);
		expect(toWorld({ ...slide, rot: 1 }, [0.5, 2, 0.5])).toEqual([12.5, 3, 20.5]);
		expect(toWorld({ ...slide, rot: 2 }, [0.5, 2, 0.5])).toEqual([10.5, 3, 22.5]);
		expect(toWorld({ ...slide, rot: 3 }, [0.5, 2, 0.5])).toEqual([10.5, 3, 20.5]);
		expect(solidBoxes(slide)).toEqual([
			{ min: [10, 1, 20], max: [11, 3, 21] },
			{ min: [10, 1, 21], max: [11, 2, 22] }
		]);
		expect(solidBoxes({ ...slide, rot: 1 })[1]).toEqual({ min: [11, 1, 20], max: [12, 2, 21] });
		expect(solidBoxes(tree('o2', [1, 1, 1]))).toEqual([objectBox(tree('o2', [1, 1, 1]))]);
	});

	it('is solid only where the object is: a gate lets the avatar through when open', () => {
		const w = flatWorld();
		const fence: ObjectInstance = { ...tree('o1', [30, 1, 30]), defId: 'fence' };
		setObject(w, 'o1', fence);
		const gate = { min: [31.2, 1, 30.4], max: [31.8, 2.8, 30.6] } as const;
		const through = (obj: ObjectInstance) => {
			setObject(w, 'o1', obj);
			return blocked(w, { min: [...gate.min], max: [...gate.max] });
		};
		expect(through(fence)).toBe(true); // shut
		expect(through({ ...fence, state: { on: true } })).toBe(false); // open
		expect(blocked(w, { min: [30.2, 1, 30.4], max: [30.8, 2.8, 30.6] })).toBe(true); // the post stays
		expect(blocked(w, { min: [30.2, 1, 29], max: [30.8, 2.8, 29.9] })).toBe(false); // beside it
	});
});
