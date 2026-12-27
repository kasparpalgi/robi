import type { Object3D } from 'three';
import { bridgeOf, type Road } from '#lib/sim/races/roads.ts';
import { isSoft, roadOf } from '#lib/sim/races/rally.ts';
import type { Side } from '#lib/sim/race.ts';
import { hourOf, type World } from '#lib/sim/world.ts';
import { ease, spring, sway, turnBy } from '../sea/parts.ts';
import { SITS, beam, carBody } from './bodies.ts';

// How the rally cars that the runners sit in (sim/races/rally.ts) move: they steer, lean, bounce and slide. What they look like: bodies.ts.
// Reads the world; never changes it.

export const RISE = { high: 0.7, long: 1.7 }; // the hump as it is drawn: how high, and how far to each side
const AWAY = Math.PI; // the nose towards −z: at the start, and at the end away from the camera

/** How high the road is `dz` blocks from the far end. */
export const roadAt = ({ hump }: Road, dz: number) =>
	RISE.high * Math.max(0, 1 - Math.abs(dz - hump) / RISE.long);

/** How a rope bridge gives way under a car: most in its middle. */
function sag(road: Road, dz: number) {
	const [from, to] = bridgeOf(road) ?? [0, 0];
	const k = (dz - from) / (to + 1 - from);
	return k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.12 : 0;
}

/** Is it dark, on the island or on the road? Then the lamps are on. */
export const isDark = (world: World) =>
	world.race?.road === 'desert' || hourOf(world) < 6.5 || hourOf(world) > 19;

/** A runner's car, hidden until it is in the race. Call `show` once the runner has been put in its place. */
export function createCar(runner: Object3D) {
	const beams = beam();
	let body: ReturnType<typeof carBody> | null = null; // built when it first races, and again for another car
	let which = '';
	let shown = false;
	const [pitch, roll, bounce] = [spring(), spring(), spring()];
	let [x, y, z, yaw, speed, skid] = [0, 0, 0, 0, 0, 0];
	return {
		show(world: World, who: Side['who'] | null, dt: number) {
			const { race } = world;
			const lane = race?.game.car ? race.sides.findIndex((s) => s.who === who) : -1;
			if (!race || lane < 0) {
				if (shown) runner.rotation.set(0, runner.rotation.y, 0);
				if (body) body.car.visible = false;
				shown = false;
				return;
			}
			const chosen = race.cars[lane];
			const sits = SITS[chosen.kind];
			if (!body || which !== `${chosen.kind}.${chosen.color}`) {
				body?.car.removeFromParent();
				body = carBody(chosen);
				which = `${chosen.kind}.${chosen.color}`;
				body.car.position.y = -sits;
				body.car.add(beams);
				runner.add(body.car);
			}
			const { car, wheels, radius } = body;
			const road = roadOf(race);
			const { position: at, rotation: turn } = runner;
			at.y = Math.max(at.y, race.at[1] + roadAt(road, at.z - race.at[2]));
			if (!shown || race.step === 'count')
				[x, y, z, yaw, speed, skid] = [at.x, at.y, at.z, AWAY, 0, 0];
			shown = car.visible = true;
			beams.visible = isDark(world);
			if (dt) {
				const now = Math.min(12, Math.hypot(at.x - x, at.z - z) / dt);
				const faster = now - speed;
				speed += faster * ease(6, dt);
				const ahead =
					race.step === 'over' ? AWAY : now > 0.6 ? Math.atan2(at.x - x, at.z - z) : yaw;
				const round = turnBy(yaw, ahead) * Math.min(8, 1 / dt); // radians a second
				yaw += round * dt;
				const up = Math.max(-9, Math.min(9, (at.y - y) / dt));
				// It dives when it brakes, squats when it goes, leans out of a turn, and is thrown about when it lands.
				sway(pitch, -0.022 * Math.max(-7, Math.min(7, faster)) - 0.045 * up, dt);
				sway(roll, 0.007 * Math.max(-6, Math.min(6, round)) * speed, dt);
				sway(bounce, 0, dt);
				if (y > race.at[1] + 0.35 && at.y < race.at[1] + 0.2) bounce.v -= 1.6;
				[x, y, z] = [at.x, at.y, at.z];
				for (const [i, { wheel, spins }] of wheels.entries()) {
					spins.rotation.x += (speed / radius) * dt;
					const steer = Math.max(-0.5, Math.min(0.5, round * 0.16));
					if (i < 2) wheel.rotation.y += (steer - wheel.rotation.y) * ease(12, dt);
				}
			}
			const t = performance.now() / 1000;
			const shake = Math.sin(t * 47 + lane) * 0.012 * Math.min(1, 0.4 + speed / 7); // the motor
			const slides = road.soft.is === 'ice' && isSoft(race, lane, [at.x, race.at[1], at.z]);
			skid += ((slides ? Math.min(1, speed / 4) : 0) - skid) * ease(5, dt);
			at.y +=
				sits - sag(road, at.z - race.at[2]) + shake + Math.max(-0.16, Math.min(0.2, bounce.at));
			turn.order = 'YXZ'; // first where it heads, then how it leans
			turn.y = yaw + Math.sin(t * 5 + lane) * 0.38 * skid; // on ice its tail swings out
			turn.x = Math.max(-0.45, Math.min(0.4, pitch.at));
			turn.z = Math.max(-0.3, Math.min(0.3, roll.at));
		}
	};
}
