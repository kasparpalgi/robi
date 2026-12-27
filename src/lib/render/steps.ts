import { defOf } from '#lib/sim/catalog/index.ts';
import {
	BARK,
	COLORS,
	GRASS,
	ICE,
	SAND,
	SNOW,
	WATER,
	blockAt,
	type World
} from '#lib/sim/world.ts';
import { palette } from './palette.ts';
import type { Rides } from './rides.ts';
import { createDrops } from './sea/drops.ts';
import type { V } from './sea/parts.ts';

// Little puffs under the feet of who runs, jumps and lands, and dust or spray behind the cars and boats of the island (sim/drive/), in the
// colour of the ground. Reads the world; never changes it.

const STRIDE = 0.85; // blocks from one puff to the next
const RUNS = 1.5; // blocks a second
const FAR = 3; // blocks in a frame: it has not walked there
const FELL = 0.2; // seconds in the air: less is only a step
const FOAM = [0xffffff, 0xe2f7ff, 0xbdeaff];
const DUST: Record<number, readonly number[]> = {
	[GRASS]: [0xe3f7d2, 0xf6fbe8, 0xcdeebb],
	[SAND]: [0xfff0c9, 0xf6e3b4, 0xffffff],
	[SNOW]: FOAM,
	[ICE]: FOAM,
	[BARK]: palette.bark,
	[WATER]: FOAM
};
const any = (spread: number) => (Math.random() - 0.5) * 2 * spread;

/** Somebody on their own feet, where they are drawn. */
export interface Walker {
	id: string;
	pos: readonly number[];
	onGround: boolean;
}
interface Track {
	at: V;
	air: number; // seconds since it was on the ground
	run: number; // blocks since the last puff
	side: number;
}

export function createSteps(world: World, rides: Rides) {
	const drops = createDrops();
	const tracks = new Map<string, Track>();

	function colorsAt([x, y, z]: readonly number[]) {
		const [cx, cz] = [Math.floor(x), Math.floor(z)];
		if (blockAt(world, cx, Math.floor(y + 0.1), cz) === WATER) return FOAM;
		const block = blockAt(world, cx, Math.floor(y - 0.5), cz);
		if (block > 0 && block < GRASS) return [palette.blocks[(block - 1) % COLORS], 0xffffff];
		return DUST[block] ?? [0xe9dfcf, 0xd8cbb8];
	}
	const throwUp = (at: V, v: V, size: number, colors: readonly number[], life = 0.55) =>
		drops.throwOne(at, v, size, life, colors[Math.floor(Math.random() * colors.length)], -0.5);

	/** All the way round, along the ground. */
	function ring([x, y, z]: readonly number[], count: number, speed: number) {
		const colors = colorsAt([x, y, z]);
		for (let i = 0; i < count; i++) {
			const a = (i / count) * Math.PI * 2;
			const [dx, dz] = [Math.sin(a), Math.cos(a)];
			throwUp(
				[x + dx * 0.2, y + 0.08, z + dz * 0.2],
				[dx * speed, 0.5, dz * speed],
				0.1 + Math.random() * 0.06,
				colors
			);
		}
	}

	/** How it has moved since the last frame. Null when it was somewhere else. */
	function follow(id: string, pos: readonly number[]) {
		const track = tracks.get(id) ?? { at: [...pos] as V, air: 0, run: 0, side: 1 };
		tracks.set(id, track);
		const [dx, dy, dz] = pos.map((v, i) => v - track.at[i]);
		track.at = [...pos] as V;
		const far = Math.hypot(dx, dz);
		return far > FAR ? null : { track, dx, dy, dz, far };
	}

	function walk({ id, pos, onGround }: Walker, dt: number) {
		const moved = follow(id, pos);
		if (!moved) return;
		const { track, dx, dy, dz, far } = moved;
		if (!onGround) {
			if (!track.air && dy > 0) ring(pos, 6, 0.9);
			track.air += dt;
			return;
		}
		if (track.air > FELL) ring(pos, 10, 1.7);
		track.air = 0;
		if (far / dt < RUNS) return;
		track.run += far;
		if (track.run < STRIDE) return;
		track.run = 0;
		track.side *= -1;
		const [ax, az] = [dx / far, dz / far];
		const colors = colorsAt(pos);
		for (let i = 0; i < 3; i++)
			throwUp(
				[pos[0] - az * 0.13 * track.side - ax * 0.1, pos[1] + 0.07, pos[2] + ax * 0.13 * track.side - az * 0.1], // prettier-ignore
				[any(0.35) - ax * 0.5, 0.4 + Math.random() * 0.4, any(0.35) - az * 0.5],
				0.08 + Math.random() * 0.07,
				colors
			);
	}

	function ride(id: string, onGround: boolean, dt: number) {
		const pose = rides.poseOf(id);
		const moved = pose && follow(id, pose.at);
		if (!moved || moved.far / dt < 1) return;
		const floats = defOf(world.objects.get(id)?.defId ?? '')?.floats;
		if ((!floats && !onGround) || Math.random() > dt * 9 * Math.min(4, moved.far / dt)) return;
		const [x, y, z] = pose.at;
		const [sx, sz] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
		const colors = floats ? FOAM : colorsAt(pose.at);
		for (const side of [-0.45, 0.45]) {
			const at: V = [
				x - sx * 1.1 + sz * side,
				y + (floats ? 0.35 : 0.15),
				z - sz * 1.1 - sx * side
			];
			const out = floats ? side * 2 : any(0.4);
			throwUp(
				at,
				[sz * out - sx * 0.8, floats ? 0.9 : 0.6, -sx * out - sz * 0.8],
				0.12 + Math.random() * 0.12,
				colors,
				0.75
			);
		}
	}

	return {
		mesh: drops.mesh,
		/** Once a frame, when all are where they are drawn. `light`: how bright the day is, 0..1, for the puffs have no light of their own. */
		update(dt: number, walkers: Walker[], light: number) {
			if (!dt) return;
			for (const w of walkers) walk(w, dt);
			for (const { id, onGround } of world.trips) ride(id, onGround, dt);
			const here = new Set([...walkers, ...world.trips].map(({ id }) => id));
			for (const id of tracks.keys()) if (!here.has(id)) tracks.delete(id);
			drops.mesh.material.color.setScalar(light);
			drops.update(dt, -2);
		}
	};
}
