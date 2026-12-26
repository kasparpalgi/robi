import { shown } from '#lib/game.svelte.ts';
import { approach } from '#lib/input/objects.ts';
import { me, myPlayer } from '#lib/me.ts';
import type { Renderer } from '#lib/render/scene.ts';
import { objectBox } from '#lib/sim/collide.ts';
import { cellOf, findPath, landing } from '#lib/sim/path.ts';
import { nearestDirty } from '#lib/sim/quest/wash.ts';
import { bodyOf, nearest } from '#lib/sim/tag/run.ts';
import { goalOf } from '#lib/sim/race.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import type { World } from '#lib/sim/world.ts';

const MARGIN = 60; // px: closer to the edge than this is out of sight
const STEP = 3; // blocks towards what is out of sight

/**
 * Where a mark of the intro (sim/onboarding.ts › Mark) is on the screen, for the pointing hand:
 * 'ahead', 'target', `object:<id>` or `robot:<id>`, 'race' for what the child runs to next, 'quest' for
 * the nearest animal in jam, 'match' for the ball, and 'tag' for who can be caught. A
 * robot's mark is the ground in front of it, on the child's side. When the mark is out of sight, the
 * hand points at the ground a few blocks towards it: a tap there walks that way, and the camera follows.
 * The hand is on an object or an animal only when a tap there reaches it. With something in the way (a house, a
 * tree: a tap on that opens its menu), it points along the path round it.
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

	/** A tap here goes to the island, not to a button or a card that lies over it. */
	const open = ([x, y]: [number, number]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS';

	let way: { key: string; cells: Vec3[] } = { key: '', cells: [] }; // the search is not for every frame

	/** The nearest point that counts as seen. */
	const inside = ([x, y]: [number, number]): [number, number] => [
		Math.min(innerWidth - MARGIN - 1, Math.max(MARGIN + 1, x)),
		Math.min(innerHeight - MARGIN - 1, Math.max(MARGIN + 1, y))
	];

	const walks = (at: [number, number]) =>
		open(at) &&
		!renderer.pickObject(...at) &&
		!(shown('robots') && renderer.pickRobot(...at)) && // before that a tap goes through them (input/taps.ts)
		!renderer.pickAnimal(...at)
			? renderer.pick(...at)
			: null;

	/**
	 * The furthest cell of the way to an object or an animal that a tap on the screen walks to. When the whole way
	 * is off the screen (behind the camera), the edge on that side: walking there turns the camera.
	 */
	function along(to: Vec3): [number, number] | null {
		const { pos } = myPlayer(world);
		const from = cellOf(pos);
		const key = `${from} ${to}`;
		if (key !== way.key) way = { key, cells: findPath(world, from, to) };
		for (let i = way.cells.length - 1; i >= 0; i--) {
			const [x, y, z] = way.cells[i];
			const at = seen(renderer.screenAt([x + 0.5, y, z + 0.5]));
			if (at && String(walks(at)) === String(way.cells[i])) return at;
		}
		const next = way.cells.at(-1) ?? to;
		const me = renderer.screenAt(pos);
		if (!me) return null;
		const [fx, fz] = renderer.camera.forward();
		const [dx, dz] = [next[0] + 0.5 - pos[0], next[2] + 0.5 - pos[2]];
		const k = 1 / (Math.hypot(dx, dz) || 1);
		const [right, ahead] = [(dz * fx - dx * fz) * k, (dx * fx + dz * fz) * k];
		// That way first. Where a roof hides it, to a side: from there the camera sees past.
		for (const [r, a] of [
			[right, ahead],
			[ahead, -right],
			[-ahead, right]
		])
			// prettier-ignore
			for (const far of [600, 300, 150]) {
				const at = inside([me[0] + r * far, me[1] - a * far]);
				const hit = walks(at);
				if (hit && hit[1] <= from[1] + 1 && String(hit) !== String(from)) return at; // no roofs
			}
		return null;
	}

	/** The point of the world a mark stands for. */
	function pointOf(mark: string, id: string | undefined): readonly number[] | null {
		if (mark === 'race') return world.race?.step === 'run' ? goalOf(world.race, 0) : null;
		if (mark === 'match') return world.match?.ball.pos ?? null;
		if (mark === 'tag') {
			const clean = world.tag?.mates.filter((m) => !m.jam) ?? [];
			const it = nearest(world, me, clean);
			return it ? bodyOf(world, it.id)!.pos : null;
		}
		if (mark === 'quest') {
			const to = nearestDirty(world, me)?.pos;
			return to ? [to[0], to[1] + 0.6, to[2]] : null;
		}
		const [x, , z] = myPlayer(world).pos;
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
		const id = mark === 'target' ? world.intro?.target : mark.split(':')[1];
		const p = pointOf(mark, id);
		if (!p) return null;
		const here = seen(renderer.screenAt(p));
		const obj = id ? world.objects.get(id) : undefined;
		const dirty = mark === 'quest' ? nearestDirty(world, me) : undefined;
		const tapped = obj?.id ?? dirty?.id;
		const hit = (at: [number, number]) =>
			open(at) && (obj ? renderer.pickObject(...at) : renderer.pickAnimal(...at)) === tapped;
		if (here && (!tapped || hit(here))) return here;
		if (tapped) return along(obj ? approach(obj) : landing(world, cellOf(p)));
		const [px, , pz] = myPlayer(world).pos;
		const k = STEP / (Math.hypot(p[0] - px, p[2] - pz) || 1);
		return seen(renderer.screenAt([px + (p[0] - px) * k, y, pz + (p[2] - pz) * k]));
	};
}
