import { sledAt } from './voyage/run.ts';

// The avatar's rides on a slide, a swing, a bed or a sledge: a short path the avatar follows instead of
// walking. Part of the tick, so the same commands always give the same ride.

type V = [number, number, number];

export interface Ride {
	kind: 'slide' | 'swing' | 'nap' | 'sled';
	from: V; // where the ride starts (a swing's seat at rest)
	to: V; // where it ends (a slide's bottom)
	dir: [number, number]; // along the ground, the way a swing swings
	t: number; // ticks so far
	ticks: number; // how long it lasts
}

export const RIDE_TICKS = { slide: 24, swing: 80, nap: 40 } as const;
const SWING = { reach: 1.6, rise: 0.6 }; // blocks forward and back, and up at the ends

/** Gets off: the avatar is where the ride would have ended. */
export function endRide(p: { pos: V; vy: number; ride: Ride | null }) {
	if (!p.ride) return;
	p.pos = rideAt({ ...p.ride, t: p.ride.ticks });
	p.vy = 0;
	p.ride = null;
}

/** Where the avatar's feet are `t` ticks into a ride. */
export function rideAt(r: Ride): V {
	if (r.kind === 'sled') return sledAt(r.t);
	const s = Math.min(r.t / r.ticks, 1);
	const [x, y, z] = r.from;
	if (r.kind === 'slide') {
		const e = s * s * (3 - 2 * s);
		return [x + (r.to[0] - x) * e, y + (r.to[1] - y) * e, z + (r.to[2] - z) * e];
	}
	if (r.kind === 'nap') return [x, y, z];
	// A swing: two swings back and forth, dying away.
	const phase = 4 * Math.PI * s;
	const k = 1 - s;
	const out = SWING.reach * k * Math.sin(phase);
	return [x + r.dir[0] * out, y + SWING.rise * k * Math.sin(phase) ** 2, z + r.dir[1] * out];
}
