import type { ObjectInstance } from '#lib/shared/save.ts';
import { defOf } from '#lib/sim/catalog/index.ts';
import { objectBox } from '#lib/sim/collide.ts';
import { FRONT, tripOf, type Seat, type Trip } from '#lib/sim/drive/seats.ts';
import { waterAt } from '#lib/sim/drive/water.ts';
import type { World } from '#lib/sim/world.ts';

// Where the cars and boats that somebody sits in are drawn (sim/drive/), smoothly between the ticks, and where the seats in them are.
// Reads the world; never changes it.

type V = [number, number, number];
export interface Pose {
	at: V; // the middle of its underside
	yaw: number;
	pitch: number; // the nose up is below 0
}
const FOLLOW = 25; // as the avatars (avatar.ts)
const TURN = 9;
const DEEP = 0.3; // of a boat, under water
const LAKE = 0.85; // the surface of the lake in its block, and that of the sea
const SEA = 0.55;
const ease = (rate: number, dt: number) => 1 - Math.exp(-dt * rate);
const turnBy = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** How high a boat lies at this place, or null when it is on land. */
export function floating(world: World, obj: ObjectInstance, x: number, z: number): number | null {
	const level = defOf(obj.defId)?.floats ? waterAt(world, x, z) : null;
	return level === null ? null : level + (level > 1 ? LAKE : SEA) - DEEP;
}

/** A car on a ramp is drawn on its slope. The simulation has only steps. */
function slope(world: World, { pos: [x, y, z] }: Trip) {
	for (const o of world.objects.values()) {
		if (o.defId !== 'ramp' || Math.abs(o.at[1] + 1 - y) > 0.1) continue;
		const [cx, cz] = [o.at[0] + 1, o.at[2] + 1];
		if (Math.abs(x - cx) > 1.5 || Math.abs(z - cz) > 1.5) continue;
		const [fx, fz] = FRONT[o.rot];
		const low = (x - cx) * fx + (z - cz) * fz; // from 1.5 before its middle to 1.5 after it
		return o.at[1] + Math.min(1, Math.max(0, (1 - low) / 2));
	}
	return null;
}

export function createRides(world: World) {
	const poses = new Map<string, Pose>();
	const restOf = (obj: ObjectInstance): Pose => {
		const { min, max } = objectBox(obj);
		const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
		return {
			at: [x, floating(world, obj, x, z) ?? min[1], z],
			yaw: (-obj.rot * Math.PI) / 2,
			pitch: 0
		};
	};
	return {
		/** Once a frame, before the objects and the avatars. */
		update(dt: number) {
			for (const { id } of world.trips) {
				const obj = world.objects.get(id);
				if (obj && !poses.has(id)) poses.set(id, restOf(obj));
			}
			for (const [id, pose] of poses) {
				const obj = world.objects.get(id);
				const trip = tripOf(world, id);
				if (!obj) {
					poses.delete(id);
					continue;
				}
				const rest = restOf(obj);
				const to: V = trip ? [...trip.pos] : rest.at;
				if (trip) to[1] = floating(world, obj, to[0], to[2]) ?? slope(world, trip) ?? to[1];
				const yaw = trip ? Math.atan2(trip.dir[0], trip.dir[1]) : rest.yaw;
				const moved = to.map((v, i) => (v - pose.at[i]) * ease(FOLLOW, dt));
				pose.at = pose.at.map((v, i) => v + moved[i]) as V;
				pose.yaw += turnBy(pose.yaw, yaw) * ease(TURN, dt);
				const along = Math.hypot(moved[0], moved[2]);
				const steep = trip && along > dt ? -Math.atan2(moved[1], along) : 0;
				pose.pitch += (Math.max(-0.5, Math.min(0.5, steep)) - pose.pitch) * ease(TURN, dt);
				const home = !trip && Math.hypot(...moved) < 0.001;
				if (home && Math.abs(turnBy(pose.yaw, yaw)) < 0.01) poses.delete(id); // it stands
			}
		},
		poseOf: (id: string) => poses.get(id),
		/** The place of a seat, and the way it looks. */
		seat({ in: id, wheel }: Seat): Pose | null {
			const pose = poses.get(id);
			const def = defOf(world.objects.get(id)?.defId ?? '');
			if (!pose || !def?.seats) return null;
			const [sx, up, sz] = def.seats[wheel ? 0 : 1];
			const [x, z] = [sx - def.footprint[0] / 2, sz - def.footprint[2] / 2];
			const [sin, cos] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
			const lift = up * Math.cos(pose.pitch) - z * Math.sin(pose.pitch);
			const [ax, ay, az] = pose.at;
			return { ...pose, at: [ax + x * cos + z * sin, ay + lift, az - x * sin + z * cos] };
		}
	};
}
export type Rides = ReturnType<typeof createRides>;
