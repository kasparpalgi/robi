import { ConeGeometry, CylinderGeometry, Group } from 'three';
import type { Race } from '#lib/sim/race.ts';
import type { Road } from '#lib/sim/races/roads.ts';
import { add, box, mat, type V } from '../sea/parts.ts';
import { middle } from './parts.ts';

// The cones of the rally. One that a car touches (event `raceTrick`, 'cone') flies away turning, and stands where it stood
// again after a while (`race.cones`).

const FALLS = 14; // blocks a second, each second
const FLIES = 2.2; // seconds

function cone() {
	const body = new Group();
	const [orange, white] = [mat(0xff7a2f), mat(0xffffff)];
	add(body, box(0.5, 0.07, 0.5), orange, [0, 0.035, 0]);
	add(body, new ConeGeometry(0.19, 0.66, 10), orange, [0, 0.38, 0]);
	add(body, new CylinderGeometry(0.088, 0.13, 0.15, 10), white, [0, 0.4, 0]);
	return body;
}

export function createCones(road: Road) {
	const group = new Group();
	const all = [0, 1].flatMap((lane) =>
		road.cones.map(([off, row], i) => {
			const home: V = [middle(lane) + off, 0, row + 0.5];
			const body = cone();
			body.position.set(...home);
			group.add(body);
			return { key: `${lane}.${i}`, body, home, v: [0, 0, 0] as V, age: Infinity };
		})
	);
	return {
		group,
		/** A car that goes this way has touched it. */
		hit(lane: number, i: number, [vx, vz]: readonly [number, number]) {
			const one = all.find((c) => c.key === `${lane}.${i}`);
			if (!one) return;
			const aside = Math.sign(one.home[0] - middle(lane)) * (1.5 + Math.random() * 2);
			one.v = [vx * 0.7 + aside, 6.5 + Math.random() * 2, vz * 0.9];
			one.age = 0;
		},
		update(dt: number, race: Race) {
			for (const one of all) {
				const { body, home, v } = one;
				one.age += dt;
				const lies = race.wait < (race.cones[one.key] ?? 0) && race.step === 'run';
				if (one.age < FLIES) {
					v[1] -= FALLS * dt;
					body.position.x += v[0] * dt;
					body.position.y = Math.max(0.1, body.position.y + v[1] * dt);
					body.position.z += v[2] * dt;
					if (body.position.y > 0.1) (body.rotateX(dt * 9), body.rotateZ(dt * 7));
					else one.v = [v[0] * 0.5, Math.abs(v[1]) * 0.4, v[2] * 0.5];
				} else if (lies) body.visible = false;
				else if (one.age < Infinity) {
					body.visible = true;
					body.rotation.set(0, 0, 0);
					body.position.set(...home);
					one.age = Infinity;
				}
			}
		}
	};
}
