import { ConeGeometry, Group, type Object3D } from 'three';
import { SIDE_COLORS } from '#lib/sim/course.ts';
import type { Side } from '#lib/sim/race.ts';
import { spins } from '#lib/sim/races/boat.ts';
import type { World } from '#lib/sim/world.ts';
import { palette } from './palette.ts';
import { add, ball, box, ease, mat, turnBy } from './sea/parts.ts';

// The speedboats that the runners sit in (sim/races/boat.ts). Reads the world; never changes it.

export const FLOAT = 0.6; // how high a runner in a boat sits: the surface is at 0.8

const OUT = Math.PI; // the bow out to sea: at the start, and at the end towards the camera

/** A speedboat with its bow towards +z, in the colour of its lane. */
export function boatBody(lane = 0) {
	const boat = new Group();
	const paint = mat(palette.blocks[SIDE_COLORS[lane]], { roughness: 0.25 });
	const white = mat(0xfffaf0);
	const dark = mat(0x3b3b4f);
	for (const x of [-0.42, 0.42]) add(boat, box(0.16, 0.42, 1.2), paint, [x, 0.3, -0.1]);
	add(boat, box(0.9, 0.16, 1.2), white, [0, 0.12, -0.1]);
	add(boat, box(1, 0.42, 0.14), paint, [0, 0.3, -0.7]);
	const bow = new ConeGeometry(0.71, 0.8, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2);
	add(boat, bow, paint, [0, 0.3, 0.9], [1, 0.42, 1]);
	const glass = mat(0xd8f4ff, { transparent: true, opacity: 0.6 });
	add(boat, box(0.8, 0.32, 0.05), glass, [0, 0.62, 0.5]).rotation.x = -0.45;
	add(boat, box(0.3, 0.5, 0.26), dark, [0, 0.4, -0.88]); // the motor
	const foam = mat(0xffffff, { transparent: true, opacity: 0.75 });
	const churn = [-0.3, 0, 0.3].map((x) =>
		add(boat, ball(0.2), foam, [x, 0.2, -1.2 - 0.2 * Math.abs(x)], [1, 0.6, 1.6])
	);
	return { boat, paint, churn };
}

/** Goes to its goal like a boat on water: past it and back, a few times. */
const spring = () => ({ at: 0, v: 0 });
function sway(s: ReturnType<typeof spring>, to: number, dt: number) {
	const step = Math.min(dt, 0.05); // a slow frame must not throw it over
	s.v += ((to - s.at) * 60 - s.v * 4) * step;
	s.at += s.v * step;
}

/** A runner's boat, hidden until it is in the race. Call `show` once the runner has been put in its place. */
export function createBoat(runner: Object3D) {
	const { boat, paint, churn } = boatBody();
	boat.visible = false;
	runner.add(boat);
	const [lift, roll] = [spring(), spring()];
	let [x, z, yaw, speed] = [0, 0, 0, 0];
	return {
		show({ race }: World, who: Side['who'] | null, dt: number) {
			const lane = race?.game.boat ? race.sides.findIndex((s) => s.who === who) : -1;
			if (!race || lane < 0) {
				if (boat.visible) runner.rotation.set(0, runner.rotation.y, 0);
				boat.visible = false;
				return;
			}
			const { position: at, rotation: turn } = runner;
			if (!boat.visible || race.step === 'count') [x, z, yaw, speed] = [at.x, at.z, OUT, 0];
			boat.visible = true;
			paint.color.setHex(palette.blocks[SIDE_COLORS[lane]]);
			// It leans into a turn, lifts its bow when it goes faster, and rocks when it stops.
			if (dt) {
				const now = Math.min(8, Math.hypot(at.x - x, at.z - z) / dt);
				const faster = now - speed;
				speed += faster * ease(6, dt);
				const ahead = race.step === 'over' ? OUT : now > 0.4 ? Math.atan2(at.x - x, at.z - z) : yaw;
				const round = turnBy(yaw, ahead) * Math.min(9, 1 / dt); // radians a second
				yaw += round * dt;
				sway(lift, -0.03 * speed - 0.06 * faster, dt);
				sway(roll, -0.014 * Math.max(-6, Math.min(6, round)) * speed, dt);
				[x, z] = [at.x, at.z];
			}
			const t = performance.now() / 1000;
			at.y += FLOAT + Math.sin(t * 2.2 + lane) * 0.06;
			for (const c of churn) c.scale.setScalar(Math.min(1.2, speed / 4) + 0.01);
			turn.order = 'YXZ'; // first where it heads, then how it leans
			turn.y = yaw;
			turn.x = Math.max(-0.4, Math.min(0.3, lift.at));
			turn.z = Math.max(-0.45, Math.min(0.45, roll.at)) + Math.sin(t * 1.7 + lane) * 0.04;
			if (race.step === 'run' && spins(race.sides[lane])) turn.y += t * 12;
		}
	};
}
