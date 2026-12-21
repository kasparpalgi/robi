import { Vector3, type PerspectiveCamera } from 'three';
import { SIZE } from '#lib/sim/world.ts';

// The first look at the island: the camera flies a curve over it, high up, and comes down behind
// the avatar, where the follow camera takes over. Each frame it starts from where the follow camera
// put it and blends from the flight to that, so the landing has no jump.

const SECONDS = 5;
const CENTER = new Vector3(SIZE[0] / 2, 2, SIZE[2] / 2);
const RADIUS = 40;
const smooth = (k: number) => k * k * (3 - 2 * k);

export function createFlyIn() {
	let t = -1; // seconds since it started; -1 when not flying
	const sky = new Vector3();
	const look = new Vector3();
	return {
		start: () => void (t = 0),
		/** After the follow camera's update. `focus`: the point it looks at. */
		update(camera: PerspectiveCamera, dt: number, focus: readonly number[]) {
			if (t < 0) return;
			t += dt;
			const k = Math.min(t / SECONDS, 1);
			if (k === 1) return void (t = -1);
			// Round the island towards the side the follow camera is on (+z), and down.
			const a = Math.PI / 2 - 2.2 * (1 - k);
			sky.set(CENTER.x + Math.cos(a) * RADIUS, 36 - 14 * k, CENTER.z + Math.sin(a) * RADIUS);
			const e = smooth(k);
			camera.position.copy(sky.lerp(camera.position, e));
			camera.lookAt(look.copy(CENTER).lerp(new Vector3(...focus), e));
		}
	};
}
