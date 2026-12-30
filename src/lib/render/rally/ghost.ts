import { Group, type Material, Mesh } from 'three';
import type { Race } from '#lib/sim/race.ts';
import { flight, roadOf } from '#lib/sim/races/rally.ts';
import { placeIn } from '#lib/sim/races/run.ts';
import type { World } from '#lib/sim/world.ts';
import { ease, turnBy } from '../sea/parts.ts';
import { carBody } from './bodies.ts';
import { roadAt } from './car.ts';

// The child's own best run (sim/races/run.ts), as a see-through car in the same lane. Only when the child likes, and against a robot.

const SEEN = 0.42; // how much of it, at most

/** The run that drives along in this race, if there is one. */
export function runOf({ garage }: World, race: Race) {
	if (!garage.ghost || race.sides[1].who !== race.game.rival) return null;
	const run = garage.best[race.road]?.[race.level];
	return run?.length ? run : null;
}

export function createGhost() {
	const group = new Group();
	group.visible = false;
	let materials: Material[] = [];
	let yaw = Math.PI;
	return {
		group,
		/** For a new race: it looks like the child's car now. */
		begin(race: Race) {
			const { car } = carBody(race.cars[0]);
			const found = new Set<Material>();
			car.traverse((o) => {
				if (!(o instanceof Mesh)) return;
				o.castShadow = false;
				found.add(o.material);
			});
			for (const m of found) m.transparent = true;
			materials = [...found];
			group.clear();
			group.add(car);
			yaw = Math.PI;
		},
		/** `z`: how far from the far end the child's car is. Where they would be in each other, it fades. */
		update(dt: number, world: World, race: Race, z: number) {
			const run = runOf(world, race);
			const at = run && race.step === 'run' ? placeIn(run, race.wait + world.acc * 20) : null;
			group.visible = at !== null;
			if (!at) return;
			const high = Math.max(flight(race, at.z, at.way), roadAt(roadOf(race), at.z));
			const [dx, dz] = [at.x - group.position.x, at.z - group.position.z];
			if (Math.hypot(dx, dz) > 0.02) yaw += turnBy(yaw, Math.atan2(dx, dz)) * ease(10, dt);
			group.position.set(at.x, high, at.z);
			group.rotation.y = yaw;
			const seen = SEEN * Math.min(1, Math.max(0.12, (Math.abs(at.z - z) - 0.6) / 2.5));
			for (const m of materials) m.opacity = seen;
		}
	};
}
