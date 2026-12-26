import type { Object3D } from 'three';
import type { Side } from '#lib/sim/race.ts';
import type { World } from '#lib/sim/world.ts';
import { createBoat } from './boat.ts';
import { createCar } from './rally/car.ts';

/** What a runner sits in during a race: a speedboat, a rally car or nothing. Call `show` once the runner has been put in its place. */
export function createVehicle(runner: Object3D) {
	const [boat, car] = [createBoat(runner), createCar(runner)];
	return {
		show(world: World, who: Side['who'] | null, dt: number) {
			boat.show(world, who, dt);
			car.show(world, who, dt);
		}
	};
}
