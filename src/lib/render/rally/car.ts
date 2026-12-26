import { ConeGeometry, CylinderGeometry, Group, MeshBasicMaterial, type Object3D } from 'three';
import { SIDE_COLORS } from '#lib/sim/course.ts';
import type { Side } from '#lib/sim/race.ts';
import { HUMP } from '#lib/sim/races/rally.ts';
import { hourOf, type World } from '#lib/sim/world.ts';
import { palette } from '../palette.ts';
import { add, ball, box, ease, mat, spring, sway, turnBy } from '../sea/parts.ts';

// The rally cars that the runners sit in (sim/races/rally.ts): open buggies on big wheels. Reads the world; never changes it.

export const SITS = 0.42; // how high the runner sits in it
const WHEEL = 0.32;
export const RISE = { high: 0.7, long: 1.7 }; // the hump as it is drawn: how high, and how far to each side
const AWAY = Math.PI; // the nose towards −z: at the start, and at the end away from the camera

/** How high the road is `dz` blocks from the far end. */
export const roadAt = (dz: number) =>
	RISE.high * Math.max(0, 1 - Math.abs(dz - HUMP.z) / RISE.long);

/** A buggy with its nose towards +z, in the colour of its lane. */
export function carBody(lane = 0) {
	const car = new Group();
	const paint = mat(palette.blocks[SIDE_COLORS[lane]], { roughness: 0.25 });
	const [white, dark, steel] = [mat(0xfffaf0), mat(0x34343f), mat(0x9aa0ad, { roughness: 0.3 })];
	const light = mat(0xfff3b0, { emissive: 0xffe07a, emissiveIntensity: 0.9 });
	add(car, box(0.92, 0.12, 1.9), dark, [0, 0.3, 0]);
	for (const x of [-0.46, 0.46]) add(car, box(0.14, 0.36, 1.1), paint, [x, 0.5, -0.1]);
	add(car, box(0.96, 0.34, 0.66), paint, [0, 0.5, 0.72]).rotation.x = 0.14;
	add(car, box(0.24, 0.02, 0.68), white, [0, 0.69, 0.72]).rotation.x = 0.14; // a stripe
	add(car, box(0.96, 0.4, 0.4), paint, [0, 0.52, -0.76]);
	add(car, box(1.02, 0.16, 0.12), steel, [0, 0.36, 1.08]);
	for (const x of [-0.32, -0.11, 0.11, 0.32]) add(car, ball(0.085), light, [x, 0.56, 1.05]);
	for (const x of [-0.36, 0.36]) {
		add(car, box(0.06, 0.34, 0.12), dark, [x, 0.86, -0.86]);
		add(car, box(0.07, 0.62, 0.07), steel, [x * 1.2, 0.95, -0.5]);
		add(car, ball(0.06), mat(0xff5a4d, { emissive: 0xff2a1a, emissiveIntensity: 0.7 }), [
			x,
			0.52,
			-0.97
		]);
	}
	add(car, box(0.94, 0.07, 0.07), steel, [0, 1.26, -0.5]); // the bar behind the driver
	add(car, box(1.16, 0.06, 0.34), white, [0, 1.05, -0.9]).rotation.x = -0.16; // the wing
	const tyre = new CylinderGeometry(WHEEL, WHEEL, 0.27, 14).rotateZ(Math.PI / 2);
	const hub = new CylinderGeometry(0.15, 0.15, 0.29, 6).rotateZ(Math.PI / 2);
	const wheels = [0.7, -0.68].flatMap((z) =>
		[-0.56, 0.56].map((x) => {
			const wheel = new Group();
			wheel.position.set(x, WHEEL, z);
			const spins = new Group();
			add(spins, tyre, dark, [0, 0, 0]);
			add(spins, hub, white, [0, 0, 0]);
			wheel.add(spins);
			car.add(wheel);
			return { wheel, spins };
		})
	);
	return { car, paint, wheels };
}

/** The light of the lamps in front, at night. */
function beam() {
	const glow = new MeshBasicMaterial({
		color: 0xfff0b0,
		transparent: true,
		opacity: 0.16,
		depthWrite: false
	});
	const beams = new Group();
	for (const x of [-0.28, 0.28]) {
		const cone = add(beams, new ConeGeometry(1.1, 6, 14, 1, true).rotateX(-Math.PI / 2), glow, [
			x,
			0.5,
			4
		]);
		cone.castShadow = false;
	}
	return beams;
}

/** A runner's car, hidden until it is in the race. Call `show` once the runner has been put in its place. */
export function createCar(runner: Object3D) {
	const { car, paint, wheels } = carBody();
	const beams = beam();
	car.add(beams);
	car.position.y = -SITS;
	car.visible = false;
	runner.add(car);
	const [pitch, roll, bounce] = [spring(), spring(), spring()];
	let [x, y, z, yaw, speed] = [0, 0, 0, 0, 0];
	return {
		show(world: World, who: Side['who'] | null, dt: number) {
			const { race } = world;
			const lane = race?.game.car ? race.sides.findIndex((s) => s.who === who) : -1;
			if (!race || lane < 0) {
				if (car.visible) runner.rotation.set(0, runner.rotation.y, 0);
				car.visible = false;
				return;
			}
			const { position: at, rotation: turn } = runner;
			at.y = Math.max(at.y, race.at[1] + roadAt(at.z - race.at[2]));
			if (!car.visible || race.step === 'count')
				[x, y, z, yaw, speed] = [at.x, at.y, at.z, AWAY, 0];
			car.visible = true;
			paint.color.setHex(palette.blocks[SIDE_COLORS[lane]]);
			const hour = hourOf(world);
			beams.visible = hour < 6.5 || hour > 19;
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
					spins.rotation.x += (speed / WHEEL) * dt;
					const steer = Math.max(-0.5, Math.min(0.5, round * 0.16));
					if (i < 2) wheel.rotation.y += (steer - wheel.rotation.y) * ease(12, dt);
				}
			}
			const t = performance.now() / 1000;
			const shake = Math.sin(t * 47 + lane) * 0.012 * Math.min(1, 0.4 + speed / 7); // the motor
			at.y += SITS + shake + Math.max(-0.16, Math.min(0.2, bounce.at));
			turn.order = 'YXZ'; // first where it heads, then how it leans
			turn.y = yaw;
			turn.x = Math.max(-0.45, Math.min(0.4, pitch.at));
			turn.z = Math.max(-0.3, Math.min(0.3, roll.at));
		}
	};
}
