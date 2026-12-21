import { describe, expect, it } from 'vitest';
import type { Rot, Vec3 } from '#lib/shared/save.ts';
import { expand, type Plan } from '../blueprints/index.ts';
import { apply } from '../commands.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { drainEvents, type World } from '../world.ts';
import { buildOf, layOut, smaller, type PlanBuild } from './planToJobs.ts';
import { findPlanSite } from './site.ts';
import { createWorld } from '../island.ts';
import { objectBox } from '../collide.ts';
import { offlineMatch } from './offlineMatch.ts';
import { wake } from '../life.ts';

// "Ehita mulle suur puumaja, kus on bassein ja kolm liumäge", as the plan in doc/plan/04-ai-agents.md.
const TREEHOUSE: PlanBuild = {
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
const taskOf = (build: PlanBuild, world = flatWorld()) => layOut(world, build, [...AT]);
const order = (world: World, build: PlanBuild) => {
	const task = taskOf(build, world);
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
		const task = taskOf(TREEHOUSE);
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
		const task = taskOf(build);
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
		['an unknown object', { parts: [], objects: [{ def: 'dragon', count: 1 }] }, 'unknownDef'],
		['a build off the map', { parts: [{ template: 'house', at: [60, 0, 0] }] }, 'noRoom'],
		[
			'too many blocks',
			{
				parts: Array.from({ length: 12 }, (_, i) => ({
					template: 'castle',
					params: { size: 9 },
					at: [(i % 3) * 14 - 16, 0, Math.floor(i / 3) * 14 - 16]
				}))
			},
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

	it('moves a part that would stand in another one', () => {
		const at = [0, 0, 0] as Vec3;
		const task = taskOf({ parts: [1, 2, 3].map(() => ({ template: 'tower', at })) });
		if (typeof task === 'string') throw task;
		const args = task.args as { at: Vec3; more: { at: Vec3 }[] };
		const spots = [args.at, ...args.more.map((p) => p.at)].map(([x, , z]) => [x, z]);
		for (const [i, a] of spots.entries())
			for (const b of spots.slice(i + 1))
				expect(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))).toBeGreaterThan(3);
	});
});

describe('an AI plan on the real island', () => {
	const { plan } = offlineMatch('Ehita mulle suur puumaja, kus on bassein ja kolm liumäge')!;

	it('finds room for the treehouse, the pool and three slides, all on the ground', () => {
		const world = createWorld(2026);
		wake(world);
		const site = findPlanSite(world, buildOf(plan), [32, 0, 25]);
		const slides = site!.plan.objects.filter((o) => o.defId === 'slide');
		expect(slides).toHaveLength(3);
		const boxes = slides.map((o) => objectBox({ ...o, id: '' }));
		expect(new Set(boxes.map((b) => b.min.join())).size).toBe(3);
		expect(apply(world, { t: 'assignTask', robot: 'kopp', task: site!.task }).ok).toBe(true);
	});

	it('builds a rocket alone, even while the child has not found it yet', () => {
		const world = createWorld(2026);
		wake(world);
		world.living = false;
		expect(world.treasures.find((t) => t.id === 'rocket')!.found).toBe(false);
		const rocket = { parts: [], objects: [{ def: 'rocket', count: 1 }] };
		const site = findPlanSite(world, rocket, [32, 0, 25])!;
		expect(apply(world, { t: 'assignTask', robot: 'kopp', task: site.task }).ok).toBe(true);
		const rockets = () => [...world.objects.values()].filter((o) => o.defId === 'rocket').length;
		for (let i = 0; i < 3000 && !world.ai.memory.kopp.length; i++) step(world, TICK_SECONDS);
		expect(rockets()).toBe(1);
		expect(world.ai.memory.kopp[0]).toMatchObject({ what: 'rocket', with: 'child' });
		expect(world.treasures.find((t) => t.id === 'rocket')!.found).toBe(false); // still to be found
		apply(world, { t: 'undo' });
		expect(rockets()).toBe(0);
	});

	it('is null when there is no room anywhere near', () => {
		const castles = {
			parts: Array.from({ length: 9 }, () => ({
				template: 'castle',
				params: { size: 15 },
				at: [0, 0, 0] as Vec3
			}))
		};
		expect(findPlanSite(createWorld(2026), castles, [32, 0, 25])).toBeNull();
	});
});

it('reads the plan of the model: params by name, places and sides', () => {
	const part = {
		template: 'pool',
		params: [{ name: 'w', value: '6' }],
		x: 9,
		z: -2,
		attach: 'none' as const,
		to: 0
	};
	const slide = { ...part, template: 'slideTower', params: [], attach: 'east' as const };
	expect(buildOf({ build: { name: '', parts: [part, slide] }, objects: [] })).toEqual({
		parts: [
			{ template: 'pool', params: { w: 6 }, at: [9, 0, -2] },
			{ template: 'slideTower', params: {}, attach: { to: 0, side: 'east' } }
		],
		objects: []
	});
});

it('has smaller builds to fall back on, down to one thing', () => {
	const part = { template: 'castle', at: [0, 0, 0] as Vec3 };
	const slides = [{ def: 'slide', count: 3 }];
	const sizes = (b: PlanBuild) =>
		smaller(b).map((s) => [s.parts.length, s.objects?.[0]?.count ?? 0]);
	expect(sizes({ parts: Array(5).fill(part), objects: slides })).toEqual([
		[2, 3],
		[1, 3],
		[1, 0]
	]);
	expect(sizes({ parts: [part] })).toEqual([]);
	expect(sizes({ parts: [], objects: slides })).toEqual([[0, 1]]);
});
