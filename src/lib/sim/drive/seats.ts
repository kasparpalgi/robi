import type { ObjectInstance, Rot, Vec3 } from '#lib/shared/save.ts';
import { defOf } from '../catalog/index.ts';
import { blocked, objectBox, reaches, type Body } from '../collide.ts';
import { wayDown } from '../down.ts';
import { cellOf, findPath, landing } from '../path.ts';
import { endRide } from '../ride.ts';
import { hypot } from '../hypot.ts';
import type { Reason } from '../rules.ts';
import { flatSpot, rings } from '../spots.ts';
import { setObject, type Player, type World } from '../world.ts';
import { waterAt, wet } from './water.ts';

// Who sits in the cars and boats. The first one in drives, and a second one sits beside. The object itself stays in the world: it
// stands on the last spot where it fits (trip.ts), so it can be saved, bumped into and got into at any moment.

export interface Seat {
	in: string; // the car's or the boat's object id
	wheel: boolean; // drives it
}

/** A car or a boat that somebody sits in. */
export interface Trip extends Body {
	id: string; // the object
	v: [number, number]; // blocks a second, along x and z
	dir: [number, number]; // where its nose points, 1 long
	fallen: [id: string, ticks: number][]; // the cones it has knocked over (tricks.ts), until they stand up again
	slalom: { last: string; side: number; n: number }; // cones passed in a row, each on the other side
	wet: string; // the puddle it is in
}

export const ROOM = 1.6; // blocks from a car to whoever is in front
export const idle = (r: World['robots'][0]) => !r.queue.length;
/** Who is not in a car, and in the way of one. */
export const people = (world: World) => [
	...[...world.players.values()].filter((p) => !p.seat),
	...world.robots.filter((r) => !idle(r))
];

/** Where an object's front looks, by its `rot`. */
export const FRONT: Record<Rot, [number, number]> = {
	0: [0, 1],
	1: [-1, 0],
	2: [0, -1],
	3: [1, 0]
};

export const ridersOf = (world: World, id: string) =>
	[...world.players.values()].filter((p) => p.seat?.in === id);
export const tripOf = (world: World, id = '') => world.trips.find((t) => t.id === id);
/** The one at the wheel, unless their computer is silent, or they are in a race. */
const awake = (world: World, id: string) =>
	ridersOf(world, id).find((p) => p.seat!.wheel && !p.away);
const middle = (obj: ObjectInstance) => {
	const { min, max } = objectBox(obj);
	return [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2] as const;
};

/** Can somebody ride in it here? A boat has to be on the water. */
export function rideable(world: World, obj: ObjectInstance): boolean {
	const def = defOf(obj.defId);
	const [x, , z] = middle(obj);
	return Boolean(def?.seats) && (!def?.floats || waterAt(world, x, z) !== null);
}

/** Sits down at the wheel (if this player `mayDrive`, and nobody has it), or else beside the one who drives. */
export function getIn(
	world: World,
	p: Player,
	obj: ObjectInstance,
	mayDrive: boolean
): Reason | null {
	if (p.seat?.in !== obj.id && !reaches(p, obj)) return 'tooFar';
	const others = ridersOf(world, obj.id).filter((q) => q !== p);
	const wheel = mayDrive && !others.some((q) => q.seat!.wheel);
	if (!wheel && !others.length) return 'notYours';
	if (others.some((q) => q.seat!.wheel === wheel)) return 'full';
	if (p.seat?.in !== obj.id) getOut(world, p);
	endRide(p);
	Object.assign(p, { seat: { in: obj.id, wheel }, path: [], target: null, wash: null });
	let trip = tripOf(world, obj.id);
	if (!trip) {
		const [x, y, z] = middle(obj);
		trip = {
			id: obj.id,
			pos: [x, (defOf(obj.defId)?.floats && waterAt(world, x, z)) || y, z],
			vy: 0,
			onGround: true,
			v: [0, 0],
			dir: [...FRONT[obj.rot]],
			fallen: lying(world),
			slalom: { last: '', side: 0, n: 0 },
			wet: ''
		};
		world.trips.push(trip);
	}
	p.pos = [...trip.pos];
	world.events.push({ t: 'objectTapped', id: obj.id });
	return null;
}

/** Steps out beside it. The other one stays in, and it stops when that was the driver. The last one out leaves it where it stands. */
export function getOut(world: World, p: Player) {
	const { seat } = p;
	if (!seat) return;
	const trip = tripOf(world, seat.in);
	const pos = trip ? beside(world, trip) : p.pos;
	Object.assign(p, { seat: null, pos, vy: 0, path: [], target: null, wash: null });
	if (!trip || ridersOf(world, seat.in).length) return;
	for (const [id] of trip.fallen) standUp(world, id);
	world.trips = world.trips.filter((t) => t !== trip);
}

/** The cones that lie on their side since an island was saved. They stand up at once. */
const lying = (world: World): Trip['fallen'] =>
	[...world.objects.values()]
		.filter((o) => o.defId === 'cone' && o.state?.on)
		.map((o) => [o.id, 1]);

/** A cone that lay on its side stands again. */
export function standUp(world: World, id: string) {
	const cone = world.objects.get(id);
	if (cone?.state?.on) setObject(world, id, { ...cone, state: { ...cone.state, on: false } });
}

/** Dry ground next to it, or the nearest there is. */
function beside(world: World, { pos }: Trip): Player['pos'] {
	const [cx, cy, cz] = cellOf(pos);
	const free = (x: number, y: number, z: number) =>
		!blocked(world, { min: [x + 0.2, y, z + 0.2], max: [x + 0.8, y + 1.8, z + 0.8] });
	const ground = (x: number, y: number, z: number) =>
		blocked(world, { min: [x + 0.2, y - 0.1, z + 0.2], max: [x + 0.8, y, z + 0.8] });
	for (const [x, z] of rings(cx, cz, 1, 3)) {
		if (waterAt(world, x, z) !== null) continue;
		const y = [cy, cy - 1, cy + 1].find((h) => h > 0 && free(x, h, z) && ground(x, h, z));
		if (y !== undefined) return [x + 0.5, y, z + 0.5];
	}
	const spot = flatSpot(world, 1, 1, [cx, cy, cz]);
	return spot ? [spot[0] + 0.5, spot[1], spot[2] + 0.5] : [...pos];
}

/**
 * May this player walk by itself? One who sits beside goes where the driver goes, and gets out with 🚪. But when nobody
 * drives, because the driver has got out, has gone or is silent, walking gets out.
 */
export function onFoot(world: World, p: Player): boolean {
	if (!p.seat) return true;
	if (p.seat.wheel || awake(world, p.seat.in)) return false;
	getOut(world, p);
	return true;
}

/** Is there somebody beside this driver? Then that one has the water. */
export const hasCompany = (world: World, p: Player) =>
	Boolean(p.seat?.wheel) && ridersOf(world, p.seat!.in).some((q) => q !== p && !q.away);

/**
 * The cells to go through to a place: on foot (off an edge when there is no other way, but not in a race or on the field), or with
 * the car or the boat that this player drives. A boat goes straight.
 * A car goes round the water and round people and robots at work: it stops for them (trip.ts), and would stand there for good.
 */
export function wayTo(world: World, p: Player, to: Vec3, within?: Parameters<typeof findPath>[3]) {
	const trip = tripOf(world, p.seat?.in);
	if (trip && defOf(world.objects.get(trip.id)?.defId ?? '')?.floats) return [to];
	const { pos, onGround } = trip ?? p;
	const from = cellOf(pos);
	const own = trip && ((o: ObjectInstance) => o.id === trip.id);
	const dry = !wet(world, pos[0], pos[1], pos[2]); // one in the lake has to get out of it
	const others = trip ? people(world).map((o) => o.pos) : [];
	const shut = (x: number, y: number, z: number) =>
		(dry && wet(world, x, y, z)) ||
		others.some(([ox, oy, oz]) => {
			const gap = hypot(x + 0.5 - ox, z + 0.5 - oz);
			// One that is too near already may still drive away.
			return gap < ROOM && gap < hypot(pos[0] - ox, pos[2] - oz) && Math.abs(y - oy) < 1.6;
		});
	const start = onGround ? from : landing(world, from);
	if (!trip && !within) return wayDown(world, start, to);
	return findPath(world, start, to, within, own, false, trip && shut);
}
