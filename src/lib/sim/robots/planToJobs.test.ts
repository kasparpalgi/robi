import { describe, expect, it } from 'vitest';
import type { Rot, Vec3 } from '#lib/shared/save.ts';
import { expand, type Plan } from '../blueprints/index.ts';
import { apply } from '../commands.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { drainEvents, type World } from '../world.ts';
import { planTask, type PlanBuild } from './planToJobs.ts';

// "Ehita mulle suur puumaja, kus on bassein ja kolm liumäge", as the plan in doc/plan/04-ai-agents.md.
const TREEHOUSE: PlanBuild = {
	name: 'Suur puumaja',
	parts: [
		{ template: 'treehouse', params: { size: 'L' }, at: [0, 0, 0] },
		{ template: 'pool', params: { w: 6, d: 4 }, at: [16, 0, 0] },
		{ template: 'slideTower', params: { height: 4 }, attach: { to: 0, side: 'east' } },
		{ template: 'slideTower', params: { height: 4 }, attach: { to: 0, side: 'south' } },
		{ template: 'slideTower', params: { height: 4 }, attach: { to: 0, side: 'west' } }
	]
};
const AT = [20, 1, 20] as const;

const robot = (w: World, id: string) => w.robots.find((r) => r.id === id)!;
const order = (world: World, build: PlanBuild) => {
	const task = planTask(build, [...AT]);
	if (typeof task === 'string') return task;
	const r = apply(world, { t: 'assignTask', robot: 'kopp', task });
	return r.ok ? null : r.reason;
};

describe('an AI plan', () => {
	it('is built by Kopp with Piilu and Tilk helping, remembered once, and taken away by one ↶', () => {
		const world = flatWorld();
		expect(order(world, TREEHOUSE)).toBeNull();
		expect(world.robots.map((r) => r.queue.map((j) => j.cap))).toEqual([
			['build'],
			['plant'],
			['transport']
		]);
		const before = world.blocks.slice();
		let slides = 0;
		for (let i = 0; world.robots.some((r) => r.queue.length); i++) {
			expect(i).toBeLessThan(6000);
			step(world, TICK_SECONDS);
			slides += drainEvents(world).filter(
				(e) => e.t === 'robotSays' && e.line === 'kopp.done1'
			).length;
		}
		expect(slides).toBe(1); // one "Valmis!" for the whole build
		const objects = [...world.objects.values()];
		expect(objects.filter((o) => o.defId === 'slide')).toHaveLength(3);
		expect(new Set(objects.map((o) => o.buildId)).size).toBe(1);
		expect(world.ai.memory.kopp).toEqual([
			expect.objectContaining({ kind: 'built', what: 'treehouse', with: 'child' })
		]);
		expect(world.undo).toHaveLength(1);
		expect(apply(world, { t: 'undo' }).ok).toBe(true);
		expect(world.blocks).toEqual(before);
		expect(world.objects.size).toBe(0);
	});

	it('puts a part on a side touching the one it is attached to', () => {
		const task = planTask(TREEHOUSE, [...AT]);
		if (typeof task === 'string') throw task;
		const { at, more } = task.args as { at: number[]; more: { at: number[]; rot: number }[] };
		expect(at).toEqual([20, 1, 20]);
		expect(more.map((p) => p.rot)).toEqual([0, 0, 1, 2]);
		expect(more[0].at).toEqual([36, 1, 20]); // the pool, where the plan says
		expect(more[1].at[0]).toBe(29); // east of the 9-wide platform
		expect(more[3].at[0] + 3).toBeLessThanOrEqual(20); // west: ends where the treehouse starts
	});

	it('puts a part on top, or north of the build, touching it', () => {
		const build: PlanBuild = {
			parts: [
				{ template: 'house', at: [0, 0, 0] },
				{ template: 'tower', params: { w: 3, height: 4 }, attach: { to: 0, side: 'top' } },
				{ template: 'slideTower', attach: { to: 0, side: 'north' } }
			]
		};
		const task = planTask(build, [20, 1, 20]);
		if (typeof task === 'string') throw task;
		const args = task.args as { more: { blueprint: string; at: Vec3; rot: Rot }[] };
		const box = (p: { blueprint: string; at: Vec3; rot?: Rot }) =>
			(expand(p.blueprint, {}, p.at, p.rot) as Plan).box;
		const house = box({ blueprint: 'house', at: [20, 1, 20] });
		const [top, north] = args.more;
		expect(top.at[1]).toBe(house.max[1]);
		expect(box(north).max[2]).toBe(house.min[2]);
		expect(north.rot).toBe(3);
	});

	it.each([
		['no parts', { parts: [] }, 'badArgs'],
		[
			'an attachment to a later part',
			{ parts: [{ template: 'pool', attach: { to: 1, side: 'east' } }] },
			'badArgs'
		],
		[
			'an unknown template',
			{ parts: [{ template: 'spaceship', at: [0, 0, 0] }] },
			'unknownTemplate'
		],
		[
			'two parts in one place',
			{
				parts: [
					{ template: 'tower', at: [0, 0, 0] },
					{ template: 'tower', at: [1, 0, 1] }
				]
			},
			'noRoom'
		],
		['a build off the map', { parts: [{ template: 'house', at: [60, 0, 0] }] }, 'outOfBounds'],
		[
			'too many blocks',
			{ parts: Array.from({ length: 12 }, (_, i) => ({ template: 'castle', at: [0, 0, i * 30] })) },
			'tooBig'
		]
	] as [string, PlanBuild, string][])(
		'is refused for %s, and nothing changes',
		(_, build, reason) => {
			const world = flatWorld();
			expect(order(world, build)).toBe(reason);
			expect(world.robots.every((r) => !r.queue.length)).toBe(true);
		}
	);
});
