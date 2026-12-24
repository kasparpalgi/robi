import { myPlayer } from '#lib/me.ts';
import type { Renderer } from '#lib/render/scene.ts';
import { objectBox } from '#lib/sim/collide.ts';
import { cellOf } from '#lib/sim/path.ts';
import { goalOf } from '#lib/sim/race.ts';
import type { World } from '#lib/sim/world.ts';

const MARGIN = 60; // px: closer to the edge than this is out of sight
const STEP = 3; // blocks towards what is out of sight

/**
 * Where a mark of the intro (sim/onboarding.ts › Mark) is on the screen, for the pointing hand:
 * 'ahead', 'target', `object:<id>` or `robot:<id>`, and 'race' for what the child runs to next. A
 * robot's mark is the ground in front of it, on the child's side. When the mark is out of sight, the
 * hand points at the ground a few blocks towards it: a tap there walks that way, and the camera follows.
 */
export function createMarks(world: World, renderer: Renderer) {
	const seen = (at: [number, number] | null) =>
		at &&
		at[0] > MARGIN &&
		at[1] > MARGIN &&
		at[0] < innerWidth - MARGIN &&
		at[1] < innerHeight - MARGIN
			? at
			: null;

	/** The point of the world a mark stands for. */
	function pointOf(mark: string): readonly number[] | null {
		if (mark === 'race') return world.race?.step === 'run' ? goalOf(world.race, 0) : null;
		const [x, , z] = myPlayer(world).pos;
		const id = mark === 'target' ? world.intro?.target : mark.split(':')[1];
		const robot = world.robots.find((r) => r.id === id);
		if (robot) {
			const [rx, ry, rz] = robot.pos;
			const k = 1.2 / (Math.hypot(x - rx, z - rz) || 1);
			return [rx + (x - rx) * k, ry, rz + (z - rz) * k];
		}
		const obj = id ? world.objects.get(id) : undefined;
		if (!obj) return null;
		const { min, max } = objectBox(obj);
		return [(min[0] + max[0]) / 2, min[1] + 0.5, (min[2] + max[2]) / 2];
	}

	return (mark: string): [number, number] | null => {
		const [x, y, z] = cellOf(myPlayer(world).pos);
		if (mark === 'ahead') {
			const [fx, fz] = renderer.camera.forward();
			return seen(renderer.screenAt([x + 0.5 + fx * 3, y, z + 0.5 + fz * 3]));
		}
		const p = pointOf(mark);
		if (!p) return null;
		const here = seen(renderer.screenAt(p));
		if (here) return here;
		const [px, , pz] = myPlayer(world).pos;
		const k = STEP / (Math.hypot(p[0] - px, p[2] - pz) || 1);
		return seen(renderer.screenAt([px + (p[0] - px) * k, y, pz + (p[2] - pz) * k]));
	};
}
