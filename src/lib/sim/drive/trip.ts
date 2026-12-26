import type { ObjectInstance, Rot, Vec3 } from '#lib/shared/save.ts';
import { animalsHere } from '../animals.ts';
import { defOf } from '../catalog/index.ts';
import { blocked, fits, moveBody, objectBox } from '../collide.ts';
import { hypot } from '../hypot.ts';
import { alongPath } from '../path.ts';
import { kept } from '../voyage/ways.ts';
import { inBounds, setObject, type Player, type World } from '../world.ts';
import { getOut, ridersOf, type Trip } from './seats.ts';
import { doTricks } from './tricks.ts';
import { waterAt } from './water.ts';

// How a car and a boat go, once a tick. The keys and the stick say which way, and a tap drives there (the driver's own `steer` and `path`).
// It never bumps into anybody: it waits for people and for robots at work. Animals and robots with nothing to do hop aside.

const TICK = 1 / 20;
const HALF = 0.45; // blocks from its middle to its side: it fits wherever a path goes
const CAR = { speed: 8, ease: 0.14 };
const BOAT = { speed: 5.5, ease: 0.07 }; // it glides
const GAIN = 1; // blocks a second faster each tick along a path
const STOPS = 0.8; // what is left of the speed after a tick with nobody at the wheel
const IN_JAM = 0.35; // of the speed, when the driver is covered in jam
const ROOM = 1.6; // blocks to whoever is in front
const WIDE = 0.8; // blocks to the side: further than this, it goes past

const idle = (r: World['robots'][0]) => !r.queue.length;
/** Who is not in a car, and in the way of one. */
const people = (world: World) => [
	...[...world.players.values()].filter((p) => !p.seat),
	...world.robots.filter((r) => !idle(r))
];

export function tickTrips(world: World) {
	for (const trip of [...world.trips]) {
		const obj = world.objects.get(trip.id);
		const riders = ridersOf(world, trip.id);
		if (!obj) {
			for (const p of riders) getOut(world, p); // it has been taken away
			continue;
		}
		roll(
			world,
			trip,
			obj,
			riders.find((p) => p.seat!.wheel && !p.away)
		);
		doTricks(world, trip);
		park(world, trip, obj);
		for (const p of riders) {
			Object.assign(p, { pos: [...trip.pos], vy: 0, onGround: trip.onGround });
			p.steer.jump = false;
			if (!p.path.length) p.target = null;
		}
	}
}

function roll(world: World, trip: Trip, obj: ObjectInstance, driver?: Player) {
	const floats = defOf(obj.defId)?.floats;
	const { speed, ease } = floats ? BOAT : CAR;
	const most = driver?.jam ? speed * IN_JAM : speed;
	const { x: sx, z: sz } = driver?.steer ?? { x: 0, z: 0 };
	const along = Boolean(driver?.path.length) && !sx && !sz;
	let [vx, vz] = trip.v;
	if (driver && (sx || sz)) {
		driver.path = [];
		vx += (sx * most - vx) * ease;
		vz += (sz * most - vz) * ease;
	} else if (driver && along) {
		const { length } = driver.path; // it brakes for the last cells
		const faster = Math.min(most, hypot(vx, vz) + GAIN, 2 + 1.5 * length);
		[vx, vz] = alongPath({ pos: trip.pos, path: driver.path }, faster, TICK);
	} else [vx, vz] = hypot(vx, vz) < 0.3 ? [0, 0] : [vx * STOPS, vz * STOPS];
	if (people(world).some((p) => ahead(trip.pos, p.pos, vx, vz))) [vx, vz] = [0, 0];

	const [x, , z] = trip.pos;
	if (floats) float(world, trip, vx, vz);
	else {
		const wet = (cx: number, cz: number) => (waterAt(world, cx, cz) ?? -9) >= trip.pos[1] - 1.5;
		const dry = !wet(x, z); // one that a child has put in the lake can get out of it
		const edge = (v: number) => v * TICK + (v > 0 ? HALF : v < 0 ? -HALF : 0);
		if (dry && wet(x + edge(vx), z)) vx = 0;
		if (dry && wet(x, z + edge(vz))) vz = 0;
		const own = (o: ObjectInstance) => o.id === trip.id || o.defId === 'cone';
		moveBody(world, trip, vx, vz, false, TICK, true, { half: HALF, skip: own });
	}
	const [mx, mz] = [trip.pos[0] - x, trip.pos[2] - z];
	const went = hypot(mx, mz);
	const there = along && !driver?.path.length;
	trip.v = there ? [0, 0] : [mx / TICK, mz / TICK];
	if (went > 0.025) trip.dir = [mx / went, mz / went];
	if (went) shoo(world, trip);
	else if (driver && trip.onGround) driver.path = []; // something is in the way
}

/** Is somebody right in front of a car that goes this way? */
function ahead(from: readonly number[], to: readonly number[], vx: number, vz: number) {
	const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
	const speed = hypot(vx, vz);
	const [on, aside] = [dx * vx + dz * vz, dx * vz - dz * vx];
	return (
		on > 0 && on < ROOM * speed && Math.abs(aside) < WIDE * speed && Math.abs(to[1] - from[1]) < 1.6
	);
}

/** On the water, and not over its edge. */
function float(world: World, trip: Trip, vx: number, vz: number) {
	const [, y] = trip.pos;
	const own = (o: ObjectInstance) => o.id === trip.id;
	const free = (x: number, z: number) =>
		[-HALF, HALF].every((i) => [-HALF, HALF].every((k) => waterAt(world, x + i, z + k) === y)) &&
		!blocked(world, { min: [x - HALF, y, z - HALF], max: [x + HALF, y + 1.8, z + HALF] }, own);
	const stuck = !free(trip.pos[0], trip.pos[2]); // put half on land: it may slide in
	const go = (x: number, z: number) =>
		(free(x, z) || (stuck && waterAt(world, x, z) === y)) && (trip.pos = [x, y, z]);
	go(trip.pos[0] + vx * TICK, trip.pos[2]);
	go(trip.pos[0], trip.pos[2] + vz * TICK);
}

/** Animals, and robots with nothing to do, hop out of the way, to the side. */
function shoo(world: World, { pos: [x, y, z], dir: [dx, dz] }: Trip) {
	const all = [...animalsHere(world), ...world.robots.filter(idle)];
	for (const a of all) {
		const [ax, az] = [a.pos[0] - x, a.pos[2] - z];
		if (hypot(ax, az) > 1.4 || Math.abs(a.pos[1] - y) > 1.5) continue;
		const side = dx * az - dz * ax < 0 ? -0.3 : 0.3;
		const to: Vec3 = [a.pos[0] - dz * side, a.pos[1], a.pos[2] + dx * side];
		const box = { min: to.map((v) => v - 0.2), max: to.map((v) => v + 0.2) };
		[box.min[1], box.max[1]] = [to[1], to[1] + 0.6];
		if (blocked(world, box as { min: Vec3; max: Vec3 })) continue;
		a.pos = [...to];
		if ('to' in a) a.to = null; // the animal looks for another place to go
	}
}

/** The object goes along: it stands on the nearest cells where it fits, turned as near as it can be. (Each is 1 wide and 2 long.) */
function park(world: World, trip: Trip, obj: ObjectInstance) {
	if (!trip.onGround) return;
	const [x, y, z] = trip.pos;
	const [dx, dz] = trip.dir;
	const across = Math.abs(dx) > Math.abs(dz);
	const rot: Rot = across ? (dx > 0 ? 3 : 1) : dz > 0 ? 0 : 2;
	const h = Math.floor(y + 1e-6);
	const at: Vec3 = across
		? [Math.round(x) - 1, h, Math.floor(z)]
		: [Math.floor(x), h, Math.round(z) - 1];
	if (rot === obj.rot && at.every((v, i) => v === obj.at[i])) return;
	const next = { ...obj, at, rot };
	const { min, max } = objectBox(next);
	if (kept(world, { min, max })) return; // it does not stay in the way there
	const on = ({ pos }: { pos: readonly number[] }) =>
		pos.every((v, i) => v > min[i] - (i === 1 ? 1.8 : 0.35) && v < max[i] + (i === 1 ? 0 : 0.35));
	if (inBounds(at) && fits(world, next) && !people(world).some(on)) setObject(world, obj.id, next);
}
