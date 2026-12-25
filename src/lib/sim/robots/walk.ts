import type { RobotId, RobotSave, Vec3 } from '#lib/shared/save.ts';
import { toWorld } from '../collide.ts';
import { cellOf, findPath } from '../path.ts';
import { SIZE, blockAt, isSolid, type Robot, type World } from '../world.ts';
import { hypot } from '../hypot.ts';

// How robots get about: along a path on the grid, at a steady pace. They do not push or bump into
// anything, so a robot never gets stuck in a build.

const STEP = 3 / 20; // blocks a tick: 3 a second
export const ROBOT_IDS: readonly RobotId[] = ['kopp', 'tilk', 'piilu'];
/** Where each robot starts, and rests when there is no charging station. */
const HOME: Record<RobotId, [number, number]> = { kopp: [37, 31], tilk: [28, 35], piilu: [34, 37] };

export const robotOf = (save: RobotSave): Robot => ({
	...save,
	activity: 'idle',
	goal: null,
	path: [],
	aim: null,
	pause: 0,
	wait: 0
});

/** The first free cell above the ground of a column. */
export function groundAt(world: World, x: number, z: number): number {
	for (let y = SIZE[1] - 1; y > 0; y--) if (isSolid(blockAt(world, x, y - 1, z))) return y;
	return 1;
}

/** A robot's place at the charging station: the three cells in front of it. */
export function padOf(world: World, id: RobotId): Vec3 {
	const station = world.objects.get('station');
	if (station) {
		const [x, y, z] = toWorld(station, [ROBOT_IDS.indexOf(id) + 0.5, 0, 1.5]);
		return [Math.floor(x), y, Math.floor(z)];
	}
	const [x, z] = HOME[id];
	return [x, groundAt(world, x, z), z];
}

/** Kopp, Tilk and Piilu, standing near the middle of the island. */
export function spawnRobots(world: World) {
	world.robots = ROBOT_IDS.map((id) => {
		const [x, z] = HOME[id];
		return robotOf({ id, pos: [x + 0.5, groundAt(world, x, z), z + 0.5], queue: [] });
	});
}

const same = (a: Vec3 | null, b: Vec3) => a !== null && a.every((v, i) => v === b[i]);

/** Walks a tick towards a cell. True once there, or as close as it can get. */
export function arrive(world: World, robot: Robot, to: Vec3): boolean {
	if (!same(robot.goal, to)) {
		robot.goal = to;
		robot.path = findPath(world, cellOf(robot.pos), to);
	}
	if (!robot.path.length) return true;
	robot.activity = 'walking';
	follow(robot, STEP);
	return false;
}

/** `left` blocks along the robot's path (or an animal's: quest/quest.ts). */
export function follow(robot: Pick<Robot, 'pos' | 'path'>, left: number) {
	while (left > 1e-9 && robot.path.length) {
		const [x, y, z] = robot.path[0];
		const target = [x + 0.5, y, z + 0.5];
		const d = hypot(...target.map((v, i) => v - robot.pos[i]));
		const k = d <= left ? 1 : left / d;
		robot.pos = robot.pos.map((v, i) => v + (target[i] - v) * k) as Robot['pos'];
		left -= d * k;
		if (k === 1) robot.path.shift();
	}
}
