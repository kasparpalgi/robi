import { describe, expect, it } from 'vitest';
import { bank } from '#lib/i18n/bank.ts';
import { P1, type Vec3 } from '#lib/shared/save.ts';
import { EMPTY, RIPE, SOWN, stageOf } from '../farm.ts';
import { apply } from '../commands.ts';
import { createWorld } from '../island.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { drainEvents, setObject, type World } from '../world.ts';
import { CAPS } from './capabilities.ts';
import { MENU, answerOf, sentenceOf, taskFor, type JobWord, type Order } from './menu.ts';
import { ROBOT_IDS } from './walk.ts';

const orders: Order[] = ROBOT_IDS.flatMap((robot) =>
	Object.entries(MENU[robot]).flatMap(([job, things]) =>
		(things.length ? things : [null]).map((thing) => ({ robot, job: job as JobWord, thing }))
	)
);
const NEAR: Vec3 = [32, 1, 26];
const give = (w: World, order: Order, near = NEAR) => {
	const task = taskFor(w, order, near, P1);
	if (typeof task === 'string') return task;
	expect(apply(w, { t: 'assignTask', robot: order.robot, task })).toMatchObject({ ok: true });
	for (let i = 0; i < 3000 && w.robots.some((r) => r.queue.length); i++) step(w, TICK_SECONDS);
	return drainEvents(w).flatMap((e) => (e.t === 'robotSays' ? [e.line] : []));
};
const objects = (w: World, def: string) => [...w.objects.values()].filter((o) => o.defId === def);
const bed = (w: World, id: string, x: number, stage: number) =>
	setObject(w, id, {
		id,
		defId: 'carrots',
		at: [x, 1, 26],
		rot: 0,
		size: 'M',
		colors: [],
		state: { stage }
	});
const built = (w: World) => w.blocks.filter((b) => b >= 1 && b <= 48).length;

describe('the words of the command builder', () => {
	it('offer each robot only what it can do', () => {
		const cap = (job: string) => (job === 'come' ? 'move' : job);
		for (const { robot, job } of orders) expect(CAPS[robot]).toContain(cap(job));
		expect(MENU.kopp).not.toHaveProperty('plant');
		expect(MENU.tilk).not.toHaveProperty('build');
	});

	it('all have a sentence, and an answer the robot can say', () => {
		for (const o of orders) {
			expect(bank[sentenceOf(o)]?.who, sentenceOf(o)).toBe('narrator');
			expect(bank[answerOf(o)]?.who, answerOf(o)).toBe(o.robot);
		}
	});

	it('all but a build are a task the robot takes', () => {
		for (const o of orders.filter((o) => o.job !== 'build')) {
			const w = createWorld(2026);
			const task = taskFor(w, o, [32, 3, 26], P1);
			if (typeof task === 'string') expect(bank[task], task).toBeDefined();
			else expect(apply(w, { t: 'assignTask', robot: o.robot, task })).toMatchObject({ ok: true });
		}
	});
});

describe('the small jobs', () => {
	it('come: the robot ends beside the avatar', () => {
		const w = flatWorld();
		give(w, { robot: 'kopp', job: 'come', thing: null });
		const { pos } = w.robots[0];
		expect(Math.hypot(pos[0] - 32.5, pos[2] - 32.5)).toBeCloseTo(1);
	});

	it('transport: three blocks land by the avatar, and one ↶ takes them away', () => {
		const w = flatWorld();
		expect(give(w, { robot: 'piilu', job: 'transport', thing: 'blocks' })).toEqual([
			'piilu.carrying',
			'piilu.hereItIs'
		]);
		expect(built(w)).toBe(3);
		expect(w.blocks[32 + 64 * (32 + 64)]).toBe(0); // not where the avatar stands
		apply(w, { t: 'undo' });
		expect(built(w)).toBe(0);
		expect(give(w, { robot: 'kopp', job: 'transport', thing: 'blocks' })).toEqual(['kopp.done1']);
	});

	it('plant: a tree, a flower and a new bed that is sown, each with its own ↶', () => {
		const w = flatWorld();
		for (const thing of ['tree', 'flower', 'carrot'])
			give(w, { robot: 'tilk', job: 'plant', thing });
		expect(['tree', 'flower', 'carrots'].map((d) => objects(w, d).length)).toEqual([1, 1, 1]);
		expect(stageOf(objects(w, 'carrots')[0])).toBe(SOWN);
		apply(w, { t: 'undo' });
		expect(['tree', 'flower', 'carrots'].map((d) => objects(w, d).length)).toEqual([1, 1, 0]);
	});

	it('plant, water and harvest go to the nearest bed that needs it', () => {
		const w = flatWorld();
		bed(w, 'far', 10, EMPTY);
		bed(w, 'near', 30, EMPTY);
		give(w, { robot: 'tilk', job: 'plant', thing: 'carrot' });
		expect(stageOf(w.objects.get('near')!)).toBe(SOWN);
		expect(stageOf(w.objects.get('far')!)).toBe(EMPTY);
		give(w, { robot: 'tilk', job: 'water', thing: null });
		expect(taskFor(w, { robot: 'tilk', job: 'water', thing: null }, NEAR, P1)).toBe(
			'tilk.alreadyWet'
		);
		expect(taskFor(w, { robot: 'tilk', job: 'harvest', thing: null }, NEAR, P1)).toBe(
			'tilk.waitGrow'
		);
		bed(w, 'near', 30, RIPE);
		give(w, { robot: 'tilk', job: 'harvest', thing: null });
		expect(stageOf(w.objects.get('near')!)).toBe(EMPTY);
	});
});
