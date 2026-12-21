import { describe, expect, it } from 'vitest';
import { et } from '#lib/i18n/et.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import { blueprints } from '../blueprints/index.ts';
import { catalog } from '../catalog/index.ts';
import { apply } from '../commands.ts';
import { createWorld } from '../island.ts';
import { wake } from '../life.ts';
import { step } from '../tick.ts';
import type { World } from '../world.ts';
import { ideas } from './ideas.ts';
import { findSite, planAt } from './site.ts';

const ids = (w: World) => ideas(w).map((i) => i.id);
const put = (w: World, def: string, at: Vec3, rot: 0 | 1 = 0) =>
	expect(apply(w, { t: 'placeObject', def, at, rot, size: 'M', colors: [] }).ok, def).toBe(true);
/** Kopp builds it, as fast as the clock runs. */
function build(w: World, blueprint: string, at: Vec3, params = {}) {
	const task = { cap: 'build', args: { blueprint, params, at } };
	expect(apply(w, { t: 'assignTask', robot: 'kopp', task })).toMatchObject({ ok: true });
	for (let i = 0; i < 5000 && w.robots.some((r) => r.queue.length); i++) step(w, 0.05);
}

describe('ideas', () => {
	it('suggest a fence for chickens without one, and stop once there is one', () => {
		const w = createWorld(2026);
		expect(ids(w)).not.toContain('fenceForChickens');
		put(w, 'coop', [30, 3, 22]);
		expect(ideas(w)[0]).toEqual({
			id: 'fenceForChickens',
			task: { robot: 'kopp', job: 'build', thing: 'fenceRing' },
			near: [30, 3, 22]
		});
		build(w, 'fenceRing', [27, 3, 19]);
		expect(ids(w)).not.toContain('fenceForChickens');
	});

	it('are gone once Kopp has built them at the spot the game suggests', () => {
		const w = createWorld(2026);
		put(w, 'coop', [30, 3, 22]);
		put(w, 'bed', [38, 3, 24]);
		for (const id of ['fenceForChickens', 'houseForBed', 'bridgeOverLake']) {
			const { task, near } = ideas(w).find((i) => i.id === id)!;
			const { thing, params } = task as { thing: string; params?: Record<string, unknown> };
			const cell = findSite(w, thing, near, params)!;
			build(w, thing, planAt(w, thing, cell, 0, params)!.at, params);
			expect(ids(w)).not.toContain(id);
		}
	});

	it('also see a fence the child put up piece by piece', () => {
		const w = createWorld(2026);
		put(w, 'coop', [30, 3, 22]);
		for (const x of [28, 30, 32]) put(w, 'fence', [x, 3, 19]);
		for (const z of [20, 22, 24]) put(w, 'fence', [27, 3, z], 1);
		expect(ids(w)).toContain('fenceForChickens'); // two sides are not enough
		for (const z of [20, 22, 24]) put(w, 'fence', [34, 3, z], 1);
		expect(ids(w)).not.toContain('fenceForChickens');
	});

	it('follow what is on the island', () => {
		const w = createWorld(2026);
		wake(w);
		w.living = false;
		expect(ids(w)).toEqual(
			expect.arrayContaining(['bridgeOverLake', 'coopForFarm', 'exploreCave'])
		);
		expect(ids(w)).not.toContain('plantCarrots'); // the island has a bed
		const bed = [...w.objects.values()].find((o) => o.defId === 'carrots')!;
		apply(w, { t: 'tapObject', id: bed.id });
		expect(ids(w)).toContain('waterCarrots');
		apply(w, { t: 'tapObject', id: bed.id });
		expect(ids(w)).not.toContain('waterCarrots');
		put(w, 'car', [30, 3, 24]);
		put(w, 'bed', [36, 3, 24]);
		expect(ids(w)).toEqual(expect.arrayContaining(['garageForCar', 'roadForCar', 'houseForBed']));
	});

	it('know a house with a roof, a door and windows from one without', () => {
		const w = createWorld(2026);
		build(w, 'house', [28, 3, 20]);
		const now = ids(w);
		expect(now).toEqual(expect.arrayContaining(['lampForNight']));
		for (const done of ['doorForHouse', 'windowForHouse', 'roofForHouse'])
			expect(now).not.toContain(done);
	});

	it('each have a line to say, and something that exists to do', () => {
		const w = createWorld(2026);
		wake(w);
		for (const def of ['coop', 'car', 'bed', 'door'])
			put(w, def, [28 + 3 * ['coop', 'car', 'bed', 'door'].indexOf(def), 3, 21]);
		const all = ideas(w);
		expect(new Set(all.map((i) => i.id)).size).toBe(all.length);
		expect(all.length).toBeGreaterThan(8);
		for (const { id, task } of all) {
			expect(et.ideas[id]).toBeTruthy();
			if ('place' in task) expect(catalog[task.place], id).toBeDefined();
			else if (task.job === 'build') expect(blueprints[task.thing], id).toBeDefined();
		}
	});
});
