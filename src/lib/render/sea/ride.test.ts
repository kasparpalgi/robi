import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { apply } from '#lib/sim/commands.ts';
import { createWorld } from '#lib/sim/island.ts';
import { cellOf } from '#lib/sim/path.ts';
import { goalOf } from '#lib/sim/race.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import { tick } from '#lib/sim/tick.ts';
import { createCameraRig } from '../camera.ts';
import { courseView } from '../race.ts';
import { createRide } from './ride.ts';

const IDS = ['p1', 'p1b'];
/** Drives a whole race with the real camera. `lanes`: who drives, the others stay at the start. Returns how far out of the picture somebody was at the most (1 is its edge). */
function film(kind: 'boat' | 'rally', lanes: number[], aspect: number) {
	const world = createWorld(1);
	spawnRobots(world);
	apply(world, { t: 'pair', face: { look: 1, color: 1 } });
	apply(world, { t: 'startRace', kind, level: 0, goal: 6, mate: 6, road: 'desert' });
	const camera = new PerspectiveCamera(50, aspect, 0.5, 1500);
	const rig = createCameraRig(camera, world);
	const ride = createRide(world, kind === 'boat' ? 'boat' : 'car');
	let out = { run: 0, over: 0 };
	for (let t = 0; world.race; t++) {
		if (t % 10 === 0 && world.race.step === 'run')
			for (const lane of lanes)
				apply(world, { t: 'walkTo', at: cellOf(goalOf(world.race, lane)) }, undefined, IDS[lane]);
		tick(world);
		const { race } = world;
		if (!race) break;
		const at = IDS.map((id) => world.players.get(id)!.pos);
		const from = courseView(world)!;
		for (let frame = 0; frame < 2; frame++) {
			ride.both(1 / 40, from, at, aspect);
			const view = ride.view();
			if (view) rig.update(1 / 40, view.at, view.yaw, false, view.away, view.away, view.tilt);
			else rig.update(1 / 40, from.at, 0, true, from.away, from.inside);
		}
		if (race.step === 'count' && race.wait < 20) continue; // it comes from the island, in a second
		if (race.step === 'over' && race.wait < 100) continue; // it goes round to the other side
		camera.updateMatrixWorld();
		for (const [x, y, z] of at) {
			const p = new Vector3(x, y + 0.5, z).project(camera);
			const far = p.z > 1 ? 9 : Math.max(Math.abs(p.x), Math.abs(p.y));
			const when = race.step === 'over' ? 'over' : 'run';
			out = { ...out, [when]: Math.max(out[when], far) };
		}
	}
	return out;
}

describe('the camera of two at one computer', () => {
	it.each(
		(['boat', 'rally'] as const).flatMap((kind) =>
			[[0], [1], [0, 1]].flatMap((lanes) =>
				[1280 / 800, 4 / 3, 2.1].map((aspect) => [kind, lanes, aspect] as const)
			)
		)
	)('%s: both are in the picture all the time when %j drive (%f)', (kind, lanes, aspect) => {
		const { run, over } = film(kind, lanes, aspect);
		expect(run).toBeGreaterThan(0);
		expect(run).toBeLessThan(0.97);
		expect(over).toBeLessThan(0.97);
	});
});
