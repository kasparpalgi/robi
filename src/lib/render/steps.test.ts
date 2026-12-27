import { expect, it } from 'vitest';
import { createWorld } from '#lib/sim/island.ts';
import { startRace } from '#lib/sim/race.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import { createRides } from './rides.ts';
import { createStands, placesAt } from './stands.ts';
import { createSteps } from './steps.ts';

const DT = 1 / 60;
function island() {
	const world = createWorld(1);
	spawnRobots(world);
	return world;
}

it('puffs under who runs, jumps and lands, and not under who stands', () => {
	const world = island();
	const steps = createSteps(world, createRides(world));
	const [x, y, z] = world.players.get('p1')!.pos;
	const go = (dz: number, up: number, onGround = up === 0) => {
		steps.update(DT, [{ id: 'p1', pos: [x, y + up, z + dz], onGround }], 1);
		return steps.mesh.count;
	};
	for (let i = 0; i < 90; i++) expect(go(0, 0)).toBe(0);
	let most = 0;
	for (let i = 0; i < 60; i++) most = Math.max(most, go(i * 0.07, 0));
	expect(most).toBeGreaterThan(2);
	for (let i = 0; i < 60; i++) go(4.13, 0);
	expect(steps.mesh.count).toBe(0);
	expect(go(4.13, 0.1)).toBe(6); // off it goes
	for (let i = 0; i < 60; i++) go(4.13, 0.8);
	expect(go(4.13, 0)).toBe(10); // and lands
	for (let i = 0; i < 60; i++) go(4.13, 0);
	expect(go(20, 0)).toBe(0); // it is somewhere else at once: it has not run there
	expect(steps.mesh.material.color.r).toBe(1);
});

it('puts the animals round a race on the meadow only, where there is room', () => {
	const world = island();
	const stands = createStands(world);
	const feet = [30, 3, 30];
	const shown = (kind: 'tower' | 'carrots' | 'chest' | 'boat' | 'rally') => {
		startRace(world, 'p1', kind, 0);
		stands.changed([{ t: 'racePlace', lane: 0 }]);
		for (let i = 0; i < 20; i++) stands.update(DT, feet);
		return stands.group.children.length;
	};
	for (const kind of ['tower', 'carrots', 'chest'] as const) {
		expect(shown(kind)).toBe(2); // the flags and the crowd
		const { race } = world;
		const places = placesAt(world, race!);
		expect(places.length).toBeGreaterThan(5);
		for (const { at } of places) expect(Math.abs(at[1] - race!.at[1])).toBeLessThanOrEqual(1);
	}
	expect(shown('boat')).toBe(0);
	expect(shown('rally')).toBe(0);
	world.race = null;
	stands.update(DT, feet);
	expect(stands.group.children.length).toBe(0);
});
