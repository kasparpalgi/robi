import { defOf } from '#lib/sim/catalog/index.ts';
import { SLED_TICKS, sledAt } from '#lib/sim/voyage/run.ts';
import { buildBody } from '../parts.ts';
import type { Pose } from '../rides.ts';

// The sledge under whoever goes down the mountain of the second island (sim/voyage/sled.ts), and how it lies on the slope.

const SEAT = 0.3; // how high one sits on it
const ROUND = 4; // ticks before and after: the way it goes
const FOLLOW = 25; // as the avatars (avatar.ts): smooth between the ticks

/** For a figure that is drawn `scale` as big as it is. Hidden until it is ridden. */
export function createSledge(scale: number) {
	const def = defOf('sled')!;
	const sledge = buildBody(def, def.colors, undefined);
	sledge.scale.setScalar(1 / scale);
	sledge.position.y = -SEAT / scale;
	sledge.visible = false;
	return sledge;
}

/** Where who sits on it is `t` ticks after it set off, and which way it goes. `was`: the place in the last frame. */
export function sledPose(t: number, was: readonly number[], dt: number): Pose {
	const [a, b] = [sledAt(Math.max(0, t - ROUND)), sledAt(Math.min(SLED_TICKS, t + ROUND))];
	const [dx, dy, dz] = [0, 1, 2].map((i) => b[i] - a[i]);
	const [x, y, z] = sledAt(t);
	const k = 1 - Math.exp(-dt * FOLLOW);
	return {
		at: [x, y + SEAT, z].map((v, i) => was[i] + (v - was[i]) * k) as Pose['at'],
		yaw: Math.atan2(dx, dz),
		pitch: -Math.atan2(dy, Math.hypot(dx, dz))
	};
}
