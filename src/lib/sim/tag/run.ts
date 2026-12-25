import type { Vec3 } from '#lib/shared/save.ts';
import { hypot } from '../hypot.ts';
import { grass } from '../match/field.ts';
import { cellOf, findPath } from '../path.ts';
import { createRng } from '../rng.ts';
import { follow } from '../robots/walk.ts';
import type { World } from '../world.ts';
import type { Mate, Tag } from './tag.ts';

// How the robots play tag: in jam they run after whoever is nearest, and clean they run away.

const NEAR = 5.5; // blocks: a clean robot runs away from who comes closer
const THINKS = 5; // ticks from one look round to the next
const KIND = 6; // blocks: a robot in jam runs after a person only when no robot is about as near
const IN_JAM = 0.55; // of its speed: jam is sticky, and a child who is clean gets away
const LOOKS = 20; // places it thinks of
const KEEPS_ON = 2;

type Point = readonly number[];
export const apart = (a: Point, b: Point) => hypot(a[0] - b[0], a[2] - b[2]);
export const bodyOf = (world: World, id: string) =>
	world.players.get(id) ?? world.robots.find((r) => r.id === id);

/** The one of `mates` that is nearest to somebody. A person counts as `kind` blocks further away. */
export function nearest(world: World, id: string, mates: Mate[], kind = 0): Mate | undefined {
	const { pos } = bodyOf(world, id)!;
	const far = (m: Mate) =>
		apart(bodyOf(world, m.id)!.pos, pos) + (world.players.has(m.id) ? kind : 0);
	return mates.toSorted((a, b) => far(a) - far(b))[0];
}

export const wayTo = (world: World, { at }: Tag, from: Point, to: Point) =>
	findPath(
		world,
		[cellOf(from)[0], at[1], cellOf(from)[2]],
		[cellOf(to)[0], at[1], cellOf(to)[2]],
		grass(at)
	);

/** Every robot, for a tick. */
export function runRobots(world: World, tag: Tag) {
	for (const [i, m] of tag.mates.entries()) {
		const robot = world.robots.find((r) => r.id === m.id);
		if (!robot || m.rest) continue;
		robot.pos = [robot.pos[0], tag.at[1], robot.pos[2]]; // after a hop
		const it = nearest(
			world,
			m.id,
			tag.mates.filter((o) => o.jam !== m.jam),
			m.jam ? KIND : 0
		);
		if (!it) continue;
		const { pos } = bodyOf(world, it.id)!;
		if ((tag.wait + i * 3) % THINKS === 0) {
			if (m.jam) robot.path = wayTo(world, tag, robot.pos, pos);
			else if (apart(pos, robot.pos) < NEAR)
				robot.path = away(world, tag, robot.pos, i, robot.path.at(-1));
		}
		robot.activity = robot.path.length ? 'walking' : 'idle';
		robot.aim = robot.path.length ? null : [pos[0] - 0.5, pos[1], pos[2] - 0.5];
		follow(robot, (tag.pace * (m.jam ? IN_JAM : 1)) / 20);
	}
}

/** The way to the best of some places. It goes on to the last one unless another is much better, so that it does not dither. */
function away(world: World, tag: Tag, from: Point, i: number, old: Vec3 | undefined): Vec3[] {
	const rng = createRng(world.seed ^ (tag.time * 31 + i));
	const { min, max } = grass(tag.at);
	const chasers = tag.mates.filter((m) => m.jam).map((m) => bodyOf(world, m.id)!.pos);
	/** Far from all in jam, and with none of them on the way there. */
	const safe = (to: Point) => {
		const on = (k: number) => [from[0] + (to[0] - from[0]) * k, 0, from[2] + (to[2] - from[2]) * k];
		const past = (c: Point) => Math.min(apart(c, on(0.25)), apart(c, on(0.5)), apart(c, on(0.75)));
		return Math.min(...chasers.map((c) => apart(c, to) + 3 * Math.min(3, past(c))));
	};
	let best: Point = old ? [old[0] + 0.5, old[1], old[2] + 0.5] : from;
	let most = safe(best) + (old ? KEEPS_ON : 0);
	for (let n = 0; n < LOOKS; n++) {
		const to = [rng.int(min[0], max[0] - 1) + 0.5, min[1], rng.int(min[2], max[2] - 1) + 0.5];
		if (safe(to) > most) [best, most] = [to, safe(to)];
	}
	return wayTo(world, tag, from, best);
}
