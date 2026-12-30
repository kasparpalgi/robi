import { expect, it } from 'vitest';
import { laneBox } from '#lib/sim/course.ts';
import { createWorld } from '#lib/sim/island.ts';
import { startRace } from '#lib/sim/race.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import { SIZE, WATER, blockAt, isSolid, type World } from '#lib/sim/world.ts';
import { pickSea } from '../picking.ts';
import { createSeaRace } from './index.ts';
import { createRide } from './ride.ts';

function race() {
	const world = createWorld(1);
	spawnRobots(world);
	startRace(world, 'p1', 'boat', 0);
	return { world, race: world.race! };
}
/** What the renderer draws of the blocks: how many, and how many of them are outside the course. */
function count(world: World, drawn: (x: number, y: number, z: number) => boolean) {
	const [x0, , z0] = world.race!.at;
	let [all, outside] = [0, 0];
	for (let y = 0; y < SIZE[1]; y++)
		for (let z = 0; z < SIZE[2]; z++)
			for (let x = 0; x < SIZE[0]; x++) {
				if (!blockAt(world, x, y, z) || !drawn(x, y, z)) continue;
				all++;
				if (x < x0 || z < z0 || x >= x0 + 13 || z >= z0 + 18) outside++;
			}
	return { all, outside };
}

it('draws nothing of the island in the speedboat race, and all of it in the others', () => {
	const { world } = race();
	const { all, outside } = count(world, createSeaRace(world).drawn()!);
	expect(all).toBeGreaterThan(80); // the shores, the buoys, the rocks and the crates
	expect(outside).toBe(0);
	startRace(world, 'p1', 'carrots', 0);
	expect(createSeaRace(world).drawn()).toBeNull();
});

it('goes through a whole race, also against a friend, and rests after it', () => {
	const { world } = race();
	const look = { look: 0, color: 0, level: 0, goal: 2 };
	for (const friend of [undefined, look]) {
		startRace(world, 'p1', 'boat', 0, { friend });
		const sea = createSeaRace(world);
		for (const step of ['count', 'run', 'over'] as const) {
			world.race!.step = step;
			world.race!.wait = 40;
			sea.update(0.05, [30, 5, 30]);
			sea.changed([{ t: 'raceBump', lane: 1, by: 'jassu' }]);
			for (let i = 0; i < 60; i++) sea.update(0.05, [30, 5, 30]);
			expect(sea.view()!.at.every(Number.isFinite)).toBe(true);
		}
		expect(sea.evening()).toBeGreaterThan(0.5);
		world.race = null;
		for (let i = 0; i < 60; i++) sea.update(0.05, [30, 5, 30]);
		expect([sea.group.visible, sea.view(), sea.evening()]).toEqual([false, null, 0]);
	}
});

it('takes a tap anywhere, also on an island or the sky, to water in the lane of the boat', () => {
	const { world, race: now } = race();
	const [x0, y0, z0] = now.at;
	const { min, max } = laneBox(now, 0);
	const eye = [x0 + 3, y0 + 6, z0 + 22] as const;
	for (let dx = -1; dx <= 1; dx += 0.1)
		for (let dy = -1; dy <= 0.5; dy += 0.1)
			for (const dz of [-1, 1]) {
				const [x, y, z] = pickSea(world, now, eye, [dx, dy, dz]);
				expect(y).toBe(y0);
				expect(x >= min[0] && x < max[0]).toBe(true);
				expect(z >= z0 + 3 && z < z0 + 15).toBe(true);
			}
	// Straight down on open water it is the cell under the finger.
	const at = pickSea(world, now, [x0 + 2.5, y0 + 9, z0 + 8.5], [0, -1, 0]);
	expect(at).toEqual([x0 + 2, y0, z0 + 8]);
	expect([blockAt(world, ...at), isSolid(WATER)]).toEqual([WATER, false]);
});

it('rides with the boat, and looks out to the crates and home with one', () => {
	const { world, race: now } = race();
	const [x0, y0, z0] = now.at;
	const ride = createRide(world, 'boat');
	const still = { at: [0, 0, 0], away: 23 };
	const pass = (feet: number[]) => {
		for (let i = 0; i < 80; i++) ride.update(0.05, still, feet, 5);
		return ride.view();
	};
	expect(pass([x0 + 3, y0, z0 + 13])).toBeNull(); // the whole course first
	now.step = 'run';
	const out = pass([x0 + 3, y0, z0 + 9])!;
	expect(out.yaw).toBe(Math.PI);
	expect(out.at[2]).toBeLessThan(z0 + 7); // ahead of the boat
	expect(out.away).toBeLessThan(13);
	now.sides[0].has = true;
	const home = pass([x0 + 3, y0, z0 + 9])!;
	expect(home.yaw).toBe(0);
	expect(home.at[2]).toBeGreaterThan(z0 + 11);
	now.step = 'over';
	expect(pass([x0 + 3, y0, z0 + 14])!.at).toEqual(
		pass([x0, y0, z0])!.at.map((v) => expect.closeTo(v, 1))
	);
});
