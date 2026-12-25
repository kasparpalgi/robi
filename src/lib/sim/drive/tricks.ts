import type { ObjectInstance, Vec3 } from '#lib/shared/save.ts';
import { objectBox } from '../collide.ts';
import { hypot } from '../hypot.ts';
import { say } from '../robots/speak.ts';
import { setObject, type Player, type World } from '../world.ts';
import { FRONT, standUp, wayTo, type Trip } from './seats.ts';

// Little challenges for the car, which Kopp builds: a ramp to jump from, a row of cones to weave through, and a puddle to
// splash. Nothing breaks and nobody loses: a cone that falls stands up again by itself.

const LEAP = 11; // blocks a second upwards: nearly two blocks high, and six far
const FAST = 4.5; // blocks a second: what a jump needs
const LIES = 100; // ticks that a cone lies
const ROW = 3; // cones, each passed on the other side

export function doTricks(world: World, trip: Trip) {
	trip.fallen = trip.fallen.filter((one) => --one[1] > 0 || standUp(world, one[0]));
	const speed = hypot(...trip.v);
	if (speed < 1) return;
	let wet = '';
	for (const obj of world.objects.values()) {
		if (Math.abs(obj.at[1] - trip.pos[1]) > 1.5) continue;
		if (obj.defId === 'ramp' && speed > FAST) jump(world, trip, obj);
		if (obj.defId === 'cone') weave(world, trip, obj);
		if (obj.defId === 'puddle' && over(trip.pos, obj)) {
			wet = obj.id;
			if (trip.wet !== wet) tell(world, trip, 'splash');
		}
	}
	trip.wet = wet;
}

type Trick = 'jump' | 'splash' | 'cone' | 'slalom';
const tell = (world: World, { id, pos }: Trip, trick: Trick) =>
	world.events.push({ t: 'trick', trick, id, at: [...pos] });

function over([x, , z]: readonly number[], obj: ObjectInstance) {
	const { min, max } = objectBox(obj);
	return x > min[0] && x < max[0] && z > min[2] && z < max[2];
}
const centre = (obj: ObjectInstance) => {
	const { min, max } = objectBox(obj);
	return [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2] as const;
};

/** Over the high end of a ramp, up it: into the air. */
function jump(world: World, trip: Trip, ramp: ObjectInstance) {
	const [fx, fz] = FRONT[ramp.rot]; // its low end
	const [cx, cz] = centre(ramp);
	const [x, y, z] = trip.pos;
	const up = -(trip.dir[0] * fx + trip.dir[1] * fz) > 0.7;
	const high = (x - cx) * fx + (z - cz) * fz < 0;
	if (!up || !high || !trip.onGround || y < ramp.at[1] + 1 || !over(trip.pos, ramp)) return;
	trip.vy = LEAP;
	trip.onGround = false;
	tell(world, trip, 'jump');
}

/** A cone falls over, or has been passed. Three in a row, each on the other side, and Kopp cheers. */
function weave(world: World, trip: Trip, cone: ObjectInstance) {
	if (cone.state?.on) return;
	const [cx, cz] = centre(cone);
	const [dx, dz] = trip.dir;
	const [x, z] = [cx - trip.pos[0], cz - trip.pos[2]];
	const near = Math.min(hypot(x, z), hypot(x - dx * 0.6, z - dz * 0.6)); // from its middle, or from its nose
	const { slalom } = trip;
	if (near < 0.7) {
		setObject(world, cone.id, { ...cone, state: { ...cone.state, on: true } });
		trip.fallen.push([cone.id, LIES]);
		trip.slalom = { last: '', side: 0, n: 0 };
		return tell(world, trip, 'cone');
	}
	if (near > 2.6 || x * dx + z * dz > 0 || slalom.last === cone.id) return;
	const side = dx * z - dz * x < 0 ? -1 : 1;
	trip.slalom = { last: cone.id, side, n: side === slalom.side ? 1 : slalom.n + 1 };
	if (trip.slalom.n !== ROW) return;
	tell(world, trip, 'slalom');
	const kopp = world.robots.find((r) => r.id === 'kopp');
	if (kopp) say(world, kopp, 'slalom');
}

/** A tap on a ramp by the one who drives: round to its low end, with a run-up, over it and on. */
export function driveOver(world: World, p: Player, ramp: ObjectInstance) {
	const [fx, fz] = FRONT[ramp.rot];
	const [cx, cz] = centre(ramp);
	const cell = (far: number): Vec3 => [
		Math.floor(cx + fx * far - 0.5),
		ramp.at[1],
		Math.floor(cz + fz * far - 0.5)
	];
	const run = Array.from({ length: 13 }, (_, i) => cell(6 - i)); // 6 blocks before its middle, and 6 after
	p.path = [...wayTo(world, p, run[0]), ...run.slice(1)];
	p.target = run.at(-1)!;
}
