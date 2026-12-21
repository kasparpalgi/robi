import { describe, expect, it } from 'vitest';
import { apply } from '../commands.ts';
import { load, toSave } from '../serialize.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { drainEvents, type GameEvent, type World } from '../world.ts';
import { assign } from './orders.ts';

const AT = [30, 1, 20];
const order = (world: World, blueprint = 'house', params = {}) =>
	apply(world, {
		t: 'assignTask',
		robot: 'kopp',
		task: { cap: 'build', args: { blueprint, params, at: AT } }
	});
const built = (w: World) => w.blocks.filter((b) => b >= 1 && b <= 53).length - 64 * 64; // less the grass
const robot = (w: World, id: string) => w.robots.find((r) => r.id === id)!;
const flowers = (w: World) => [...w.objects.values()].filter((o) => o.defId === 'flower');
const busy = (w: World) => w.robots.some((r) => r.queue.length);

const lines = (events: GameEvent[]) => events.flatMap((e) => (e.t === 'robotSays' ? [e.line] : []));
const ticks = (world: World, n: number) => {
	for (let i = 0; i < n; i++) step(world, TICK_SECONDS);
};

/** Runs the world until `done`, a tick at a time. Returns what happened. */
function events(world: World, done: (w: World) => boolean): GameEvent[] {
	const all: GameEvent[] = [];
	for (let i = 0; !done(world); i++) {
		expect(i).toBeLessThan(4000);
		ticks(world, 1);
		all.push(...drainEvents(world));
	}
	return all;
}
const run = (world: World, done: (w: World) => boolean) => lines(events(world, done));

describe('a build', () => {
	it('is done by all three robots together, and one ↶ takes it all away', () => {
		const world = flatWorld();
		expect(order(world).ok).toBe(true);
		expect(robot(world, 'piilu').queue.map((j) => j.cap)).toEqual(['transport']);
		expect(robot(world, 'kopp').queue.map((j) => j.cap)).toEqual(['build']);
		expect(robot(world, 'tilk').queue.map((j) => j.cap)).toEqual(['plant']);
		// Kopp waits for Piilu's blocks before the first one goes in.
		const said = run(world, (w) => !robot(w, 'piilu').queue.length);
		expect(built(world)).toBe(0);
		said.push(
			...run(world, (w) => {
				if (robot(w, 'kopp').queue.length) expect(flowers(w)).toHaveLength(0); // Tilk plants afterwards
				return !robot(w, 'kopp').queue.length;
			})
		);
		expect(built(world)).toBeGreaterThan(100);
		expect(world.objects.size - flowers(world).length).toBe(3); // the door and two windows
		said.push(...run(world, (w) => !busy(w)));
		expect(flowers(world).length).toBeGreaterThan(3);
		const ids = [...new Set([...world.objects.values()].map((o) => o.buildId))];
		expect(ids).toEqual([expect.stringMatching(/^b\d+$/)]); // all of one build
		expect(said).toEqual([
			'kopp.askPiilu',
			'piilu.carrying',
			'piilu.delivered',
			'kopp.start',
			'kopp.halfway',
			'kopp.done1',
			'tilk.planting',
			'tilk.done1'
		]);
		expect(world.undo).toHaveLength(1);
		expect(apply(world, { t: 'undo' }).ok).toBe(true);
		expect(built(world)).toBe(0);
		expect(world.objects.size).toBe(0);
	});

	it('is still one ↶ after a reload halfway through', () => {
		const world = flatWorld();
		order(world);
		run(world, (w) => built(w) >= 30);
		const json = JSON.parse(JSON.stringify(toSave(world, '')));
		expect(json.builds).toHaveLength(1);
		const again = load(json);
		run(again, (w) => !busy(w));
		expect(built(again)).toBeGreaterThan(30);
		expect(flowers(again).length).toBeGreaterThan(0);
		expect(again.undo).toHaveLength(1);
		expect(apply(again, { t: 'undo' }).ok).toBe(true);
		expect(built(again)).toBe(0);
		expect(again.objects.size).toBe(0);
		expect(toSave(again, '').builds).toEqual([]);
	});

	it('puts its blocks in from the bottom row up', () => {
		const world = flatWorld();
		order(world, 'tower');
		const ys = events(world, (w) => !robot(w, 'kopp').queue.length).flatMap((e) =>
			e.t === 'blockChanged' ? [e.at[1]] : []
		);
		expect(ys.length).toBeGreaterThan(20);
		expect(ys).toEqual(ys.toSorted((a, b) => a - b));
	});

	it('stops at ✋, and what was half built stays until ↶', () => {
		const world = flatWorld();
		order(world);
		run(world, (w) => built(w) >= 30);
		expect(apply(world, { t: 'stopRobots' }).ok).toBe(true);
		expect(lines(drainEvents(world))).toEqual(['kopp.stopped', 'tilk.stopped']);
		expect(busy(world)).toBe(false);
		const half = built(world);
		ticks(world, 40); // nothing more happens
		expect(built(world)).toBe(half);
		expect(robot(world, 'kopp').activity).toBe('idle');
		apply(world, { t: 'undo' });
		expect(built(world)).toBe(0);
	});

	it('carries on after a reload, and ends the same', () => {
		const once = flatWorld();
		order(once);
		run(once, (w) => !busy(w));

		let world = flatWorld();
		order(world);
		run(world, (w) => built(w) >= 50);
		world = load(JSON.parse(JSON.stringify(toSave(world, ''))));
		expect(robot(world, 'kopp').queue[0].step).toBeGreaterThanOrEqual(50);
		run(world, (w) => !busy(w));
		expect(world.blocks).toEqual(once.blocks);
		expect(flowers(world).map((f) => f.at)).toEqual(flowers(once).map((f) => f.at));
	});

	it('stops when ↶ takes it away halfway', () => {
		const world = flatWorld();
		order(world);
		run(world, (w) => built(w) >= 20);
		apply(world, { t: 'undo' });
		expect(busy(world)).toBe(false);
		expect(built(world)).toBe(0);
	});

	it('gives a build of its own to each order, in turn', () => {
		const world = flatWorld();
		order(world, 'path');
		apply(world, {
			t: 'assignTask',
			robot: 'kopp',
			task: { cap: 'build', args: { blueprint: 'pool', at: [10, 1, 40] } }
		});
		run(world, (w) => !busy(w));
		expect(world.undo).toHaveLength(2);
		apply(world, { t: 'undo' });
		expect(built(world)).toBe(16); // the path is still there
	});
});

describe('the other jobs', () => {
	it('walk, explore, talk, carry and plant', () => {
		const world = flatWorld();
		const task = (robot: string, cap: string, args: object) =>
			apply(world, { t: 'assignTask', robot, task: { cap, args } }).ok;
		expect(task('kopp', 'move', { to: [20, 1, 20] })).toBe(true);
		expect(task('piilu', 'explore', { to: [40, 1, 45] })).toBe(true);
		expect(task('tilk', 'plant', { what: 'flower', at: [25, 1, 30] })).toBe(true);
		expect(task('kopp', 'talk', { line: 'kopp.greet1' })).toBe(true);
		expect(task('kopp', 'transport', { what: 'blocks', to: [22, 1, 22] })).toBe(true);
		const said = run(world, (w) => !busy(w));
		expect(robot(world, 'kopp').pos).toEqual([22.5, 1, 22.5]);
		expect(robot(world, 'piilu').pos).toEqual([40.5, 1, 45.5]);
		expect(flowers(world).map((f) => f.at)).toEqual([[25, 1, 30]]);
		expect(said).toEqual(
			expect.arrayContaining(['kopp.greet1', 'piilu.hereItIs', 'tilk.planting', 'kopp.done1'])
		);
	});

	it('a child job goes ahead of other jobs', () => {
		const world = flatWorld();
		assign(world, 'piilu', { cap: 'move', args: { to: [5, 1, 5] } }, 'schedule');
		assign(world, 'piilu', { cap: 'move', args: { to: [6, 1, 6] } }, 'schedule');
		assign(world, 'piilu', { cap: 'explore', args: { to: [7, 1, 7] } });
		assign(world, 'piilu', { cap: 'explore', args: { to: [8, 1, 8] } });
		expect(robot(world, 'piilu').queue.map((j) => j.args.to)).toEqual([
			[7, 1, 7],
			[8, 1, 8],
			[5, 1, 5],
			[6, 1, 6]
		]);
	});
});

describe('the end of a session', () => {
	it('sends every robot home from what it was doing, and they stay there', () => {
		const w = flatWorld();
		w.living = true;
		order(w);
		ticks(w, 40);
		const events: GameEvent[] = [];
		expect(apply(w, { t: 'bedtime' }).ok).toBe(true);
		for (let i = 0; i < 2000 && busy(w); i++) {
			step(w, TICK_SECONDS);
			events.push(...drainEvents(w));
		}
		expect(busy(w)).toBe(false);
		expect(events.some((e) => e.t === 'built')).toBe(false); // the house was left
		ticks(w, 200);
		expect(busy(w)).toBe(false); // no new day of their own
		const home = { kopp: [37, 31], tilk: [28, 35], piilu: [34, 37] };
		for (const r of w.robots)
			expect([Math.floor(r.pos[0]), Math.floor(r.pos[2])]).toEqual(home[r.id]);
	});

	it('tells when a build is finished, with its box', () => {
		const w = flatWorld();
		order(w, 'tower');
		const events: GameEvent[] = [];
		for (let i = 0; i < 3000 && !events.some((e) => e.t === 'built'); i++) {
			step(w, TICK_SECONDS);
			events.push(...drainEvents(w));
		}
		expect(events.find((e) => e.t === 'built')).toMatchObject({ min: AT });
	});
});
