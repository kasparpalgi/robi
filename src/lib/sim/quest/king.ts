import type { Vec3 } from '#lib/shared/save.ts';
import { cellOf } from '../path.ts';
import { nearestPlayer } from '../players.ts';
import type { Rng } from '../rng.ts';
import { flatSpot } from '../spots.ts';
import type { World } from '../world.ts';
import { hypot } from '../hypot.ts';

// The Jam King: a big ball of jam with a crown, who has a bear inside. He hops after the players. A ring shows where he
// will land, and whoever still stands in it then is covered in jam and slow for a while. Nobody loses anything.

type Point = [number, number, number];
export interface King {
	pos: Point;
	jam: number;
	most: number; // when he came
	rest: number; // ticks until his next hop
	hop: { from: Point; to: Point; t: number } | null; // `t` ticks into it. Below 0 he crouches, and the ring is already there
}

export const HOP = 24; // ticks in the air
export const CROUCH = 16; // and before that
export const SPLAT = 2.4; // blocks round the place where he lands
export const STUCK = 80; // ticks
const FALL = 14; // blocks above the ground, when he comes
const LEAP = 6; // blocks at most in one hop
const REST = 45; // ticks between two hops

const middle = ([x, y, z]: Vec3): Point => [x + 0.5, y, z + 0.5];

/** He falls from the sky, some way from the player he comes for. */
export function kingFor(world: World, near: readonly number[], jam: number): King {
	const [x, y, z] = cellOf(near);
	const to = middle(
		flatSpot(world, 3, 3, [x, y, z - 6]) ?? flatSpot(world, 1, 1, [x, y, z]) ?? [x, y, z]
	);
	const from: Point = [to[0], to[1] + FALL, to[2]];
	return { pos: from, jam, most: jam, rest: REST, hop: { from, to, t: -CROUCH } };
}

/** One tick. Returns true when he lands. */
export function tickKing(world: World, king: King, rng: Rng): boolean {
	const { hop } = king;
	if (!hop) {
		if (--king.rest > 0) return false;
		king.hop = { from: king.pos, to: next(world, king, rng), t: -CROUCH };
		return false;
	}
	if (++hop.t < 0) return false;
	const k = hop.t / HOP;
	const up = 4 * 3 * k * (1 - k); // three blocks high in the middle
	king.pos = hop.from.map((v, i) => v + (hop.to[i] - v) * k + (i === 1 ? up : 0)) as Point;
	if (hop.t < HOP) return false;
	king.pos = hop.to;
	king.hop = null;
	king.rest = REST;
	splat(world, king.pos);
	return true;
}

/** Towards the nearest player, not always exactly. */
function next(world: World, { pos }: King, rng: Rng): Point {
	const [px, py, pz] = nearestPlayer(world, pos).pos;
	const k = Math.min(1, LEAP / (hypot(px - pos[0], pz - pos[2]) || 1));
	const at = (from: number, to: number) => Math.floor(from + (to - from) * k) + rng.int(-1, 1);
	const spot = flatSpot(world, 1, 1, [at(pos[0], px), Math.floor(py), at(pos[2], pz)]);
	return spot ? middle(spot) : pos;
}

function splat(world: World, at: Point) {
	world.events.push({ t: 'splat', at });
	for (const [by, p] of world.players) {
		const [x, y, z] = p.pos;
		if (p.away || p.jam || hypot(x - at[0], z - at[2]) > SPLAT || Math.abs(y - at[1]) > 2) continue;
		p.jam = STUCK;
		p.wash = null;
		p.path = [];
		world.events.push({ t: 'jammed', by });
	}
}
