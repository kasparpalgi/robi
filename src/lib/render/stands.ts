import { CylinderGeometry, Group, ConeGeometry } from 'three';
import { objectBox } from '#lib/sim/collide.ts';
import { widthOf } from '#lib/sim/course.ts';
import type { Race } from '#lib/sim/race.ts';
import { rideOf } from '#lib/sim/races/types.ts';
import { AIR, SIZE, WATER, blockAt, type GameEvent, type World } from '#lib/sim/world.ts';
import { FLAGS, createCrowd } from './crowd.ts';
import { melt } from './melt.ts';
import { add, box, mat, type V } from './sea/parts.ts';

// What the races on the meadow (the tower, the carrots and the chest) have round their course: animals who cheer, and a string of
// flags over its far end. The boats and the rally have a world of their own. Reads the world; never changes it.

const TALL = 3.3; // blocks: the poles
const STEEP = 1; // a block higher or lower than the course is still a good place to stand

/** A string of flags from one pole to another, `width` blocks from the first. */
function garland(width: number) {
	const parts = new Group();
	const [white, last] = [mat(0xfffaf0), width - 1];
	for (const x of [0, last]) {
		add(parts, new CylinderGeometry(0.07, 0.09, TALL, 8), white, [x, TALL / 2, 0]);
		add(parts, box(0.2, 0.2, 0.2), mat(FLAGS[1]), [x, TALL + 0.05, 0]);
	}
	const count = Math.round(width * 1.5);
	const hangs = (k: number) => TALL - 0.1 - Math.sin(k * Math.PI) * 0.7;
	for (let i = 0; i < count; i++) {
		const [from, to] = [i / count, (i + 1) / count];
		const [low, high] = [hangs(from), hangs(to)];
		const [x, y] = [((from + to) / 2) * last, (low + high) / 2];
		const long = Math.hypot(last / count, high - low);
		const turn = Math.atan2(high - low, last / count);
		add(parts, box(long, 0.03, 0.03), white, [x, y, 0]).rotation.z = turn;
		const flag = new ConeGeometry(0.2, 0.46, 3).rotateX(Math.PI);
		add(parts, flag, mat(FLAGS[i % 4]), [x, y - 0.23, 0], [1, 1, 0.12]).rotation.z = turn;
	}
	return melt(parts, mat(0xffffff, { vertexColors: true }));
}

/** The height where somebody can stand in this column, or null: water, a house or a thing is there. */
function footing(world: World, x: number, z: number): number | null {
	if (x < 0 || z < 0 || x >= SIZE[0] || z >= SIZE[2]) return null;
	let y = SIZE[1] - 1;
	while (y > 0 && blockAt(world, x, y, z) === AIR) y--;
	if (blockAt(world, x, y, z) === WATER) return null;
	for (const obj of world.objects.values()) {
		const { min, max } = objectBox(obj);
		// A bale is a bit wider than its block.
		if (x + 1.2 > min[0] && x - 0.2 < max[0] && z + 1.2 > min[2] && z - 0.2 < max[2]) return null;
	}
	return y + 1;
}

/** Where they stand: along both sides, and behind the far end. Only where there is room. */
export function placesAt(world: World, { game, at: [x0, y0, z0] }: Race) {
	const width = widthOf(game);
	const places: { at: V; yaw: number }[] = [];
	const put = (x: number, z: number, yaw: number) => {
		const y = footing(world, x, z);
		if (y !== null && Math.abs(y - y0) <= STEEP) places.push({ at: [x + 0.5, y, z + 0.5], yaw });
	};
	for (let dz = 0; dz < game.depth - 2; dz += 3) {
		put(x0 - 2, z0 + dz, 1.1); // to the course, and a little to the camera
		put(x0 + width + 1, z0 + dz, -1.1);
	}
	for (let dx = 1; dx < width; dx += 3) put(x0 + dx, z0 - 2, 0);
	return places;
}

export function createStands(world: World) {
	const group = new Group();
	const strings = new Map<number, ReturnType<typeof garland>>(); // by the width of the course
	let last: Race | null = null;
	let crowd: ReturnType<typeof createCrowd> | null = null;
	let hopped = 9; // seconds since the child brought something home

	const seen = () => (world.race && !rideOf(world.race.game) ? world.race : null);
	function begin(race: Race | null) {
		crowd?.dispose();
		crowd = null;
		group.clear();
		if (!race) return;
		const width = widthOf(race.game);
		const string = strings.get(width) ?? garland(width);
		strings.set(width, string);
		const [x, y, z] = race.at;
		string.position.set(x + 0.5, y + 1, z + 0.5); // on the corners of the wall
		crowd = createCrowd(placesAt(world, race));
		group.add(string, crowd.group);
		hopped = 9;
	}
	return {
		group,
		changed(events: GameEvent[]) {
			for (const e of events) if (e.t === 'racePlace' && e.lane === 0) hopped = 0;
		},
		/** Once a frame. `feet`: where the child's own avatar is drawn. */
		update(dt: number, feet: readonly number[]) {
			const race = seen();
			if (race !== last) begin(race);
			last = race;
			if (!race || !crowd) return;
			hopped += dt;
			const { who } = race.sides[1];
			const rival = race.friend ?? world.robots.find((r) => r.id === who);
			crowd.update(
				performance.now() / 1000,
				[feet[2], rival?.pos[2] ?? feet[2]],
				race.step === 'over',
				hopped
			);
		}
	};
}
