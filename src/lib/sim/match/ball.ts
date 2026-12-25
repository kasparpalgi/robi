import type { Vec3 } from '#lib/shared/save.ts';
import { hypot } from '../hypot.ts';
import { GOAL, NET, grass, middleOf } from './field.ts';

// The football: it rolls, slows down, and bounces from the walls and the ground. Every page of a shared island works it out
// for itself, so there is only mathematics here that is the same in every browser.

type Point = [number, number, number];
export interface Ball {
	pos: Point; // the middle of it
	v: Point; // blocks a second
	off: number; // ticks until anybody can kick it again
}

export const RADIUS = 0.35;
const TICK = 1 / 20;
const FALLS = 20; // blocks a second, each second
const ROLLS = 0.965; // of its speed is left after a tick on the grass
const FROM_WALL = 0.75; // and after a wall
const FROM_GROUND = 0.5;
const SLOW = 0.15; // blocks a second: it stops

/** On the spot in the middle. */
export const newBall = (at: Vec3): Ball => {
	const [x, y, z] = middleOf(at);
	return { pos: [x, y + RADIUS, z], v: [0, 0, 0], off: 0 };
};

/** One tick. Says whether it has hit a wall, and in whose goal it is, if in one. */
export function roll(ball: Ball, at: Vec3): { hit: boolean; goal: 0 | 1 | null } {
	const { min, max } = grass(at);
	const { pos, v } = ball;
	const middle = middleOf(at)[2];
	const before = pos[0];
	ball.off = Math.max(0, ball.off - 1);
	for (const i of [0, 1, 2]) pos[i] += v[i] * TICK;

	const floor = min[1] + RADIUS;
	if (pos[1] <= floor) {
		pos[1] = floor;
		v[1] = v[1] < -2 ? -v[1] * FROM_GROUND : 0;
		for (const i of [0, 2]) v[i] = hypot(v[0], v[2]) < SLOW ? 0 : v[i] * ROLLS;
	} else v[1] -= FALLS * TICK;

	let hit = false;
	const keep = (i: 0 | 2, low: number, high: number) => {
		const to = Math.min(high, Math.max(low, pos[i]));
		if (to === pos[i]) return;
		pos[i] = to;
		v[i] *= -FROM_WALL;
		hit = true;
	};
	const mouth = GOAL / 2 - RADIUS;
	const inside = before < min[0] + RADIUS || before > max[0] - RADIUS; // past the posts already
	if (inside) keep(2, middle - mouth, middle + mouth);
	else keep(2, min[2] + RADIUS, max[2] - RADIUS);
	const open = Math.abs(pos[2] - middle) <= mouth;
	const deep = open ? NET - RADIUS : -RADIUS; // as far as the net, or the wall
	keep(0, min[0] - deep, max[0] + deep);
	if (hit && open && deep > 0) [v[0], v[2]] = [0, 0]; // the net holds it
	return { hit, goal: pos[0] < min[0] ? 0 : pos[0] > max[0] ? 1 : null };
}
