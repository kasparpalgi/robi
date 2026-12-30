import { expect, it } from 'vitest';
import { createWorld } from '#lib/sim/island.ts';
import { startRace } from '#lib/sim/race.ts';
import { RoadKind } from '#lib/shared/garage.ts';
import { ROADS } from '#lib/sim/races/roads.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import { pickSea } from '../picking.ts';
import { createRide } from '../sea/ride.ts';
import { roadAt } from './car.ts';
import { createRally } from './index.ts';
import { createTrack } from './track.ts';

function race() {
	const world = createWorld(1);
	spawnRobots(world);
	startRace(world, 'p1', 'rally', 0);
	return { world, race: world.race! };
}

it('goes through a whole rally, also against a friend, and rests after it', () => {
	const { world } = race();
	const look = { look: 0, color: 0, level: 0, goal: 6 };
	const roads = RoadKind.options.map((road) => [undefined, road] as const);
	for (const [friend, road] of [...roads, [look, 'forest'] as const]) {
		world.garage.ghost = true;
		world.garage.best = { [road]: [[40, 465, 40, 450, 40, 440, 40, 430], [], []] };
		startRace(world, 'p1', 'rally', 0, { friend, goal: 6, road });
		const now = world.race!;
		const rally = createRally(world);
		expect(rally.drawn()!()).toBe(false); // the island waits out of sight
		for (const step of ['count', 'run', 'over'] as const) {
			now.step = step;
			now.wait = 40;
			now.sides[0].done = 1;
			now.sides[0].push = step === 'run' ? 20 : 0;
			rally.update(0.05, [30, 5, 30]);
			rally.changed([
				{ t: 'raceTrick', lane: 0, trick: ROADS[road].soft.is },
				{ t: 'raceTrick', lane: 0, trick: 'cone', cone: 1 },
				{ t: 'raceTrick', lane: 0, trick: 'horn' },
				{ t: 'racePlace', lane: 0 }
			]);
			for (let i = 0; i < 60; i++) rally.update(0.05, [30, 5, 30]);
			expect(rally.view()!.at.every(Number.isFinite)).toBe(true);
			expect(rally.rush() > 0.5).toBe(step === 'run');
		}
		expect(rally.evening()).toBeGreaterThan(0.9);
		world.race = null;
		for (let i = 0; i < 60; i++) rally.update(0.05, [30, 5, 30]);
		expect([rally.group.visible, rally.view(), rally.evening(), rally.rush()]).toEqual([
			false,
			null,
			0,
			0
		]);
	}
	startRace(world, 'p1', 'carrots', 0);
	expect(createRally(world).drawn()).toBeNull();
});

it('looks out to the far gate, and home after it', () => {
	const { world, race: now } = race();
	const [x0, y0, z0] = now.at;
	const ride = createRide(world, 'car');
	now.step = 'run';
	const yaw = (done: number, z: number) => {
		now.sides[0].done = done;
		ride.update(0.05, { at: [0, 0, 0], away: 9 }, [x0 + 4, y0, z0 + z], 7);
		return ride.view()!.yaw;
	};
	expect([yaw(0, 46), yaw(2, 10), yaw(3, 4), yaw(5, 40), yaw(6, 46)]).toEqual([
		Math.PI,
		Math.PI,
		0,
		0,
		Math.PI
	]);
});

it('lifts a gate out of the way of the camera once the car is through, and not the others', () => {
	const { race: now } = race();
	now.step = 'run';
	now.sides[0].done = 1;
	const track = createTrack('forest');
	const before = track.group.children.map((c) => c.position.y);
	for (let i = 0; i < 60; i++) track.update(0.05, i, now, ROADS.forest.gates[0] - 3);
	const up = track.group.children.filter((c, i) => c.position.y > before[i] + 4);
	expect(up.map((c) => c.position.z)).toEqual([
		ROADS.forest.gates[0] + 0.5,
		ROADS.forest.gates[0] + 0.5
	]); // in both lanes
});

it('is highest in the middle of the hump, and flat beside it', () => {
	expect([10.5, 12.5, 14.5].map((dz) => roadAt(ROADS.forest, dz))).toEqual([0, 0.7, 0]);
});

it('takes a tap anywhere to the road in the lane of the car', () => {
	const { world, race: now } = race();
	const [x0, y0, z0] = now.at;
	const straightDown = pickSea(world, now, [x0 + 2.5, y0 + 9, z0 + 30.5], [0, -1, 0]);
	expect(straightDown).toEqual([x0 + 2, y0, z0 + 30]);
	const sky = pickSea(world, now, [x0 + 4, y0 + 6, z0 + 48], [0, 0.4, -1]);
	expect(sky).toEqual([x0 + 4, y0, z0 + 1]);
});
