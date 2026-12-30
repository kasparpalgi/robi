import type { PerspectiveCamera } from 'three';
import type { World } from '#lib/sim/world.ts';
import { castRay } from './picking.ts';

// The third-person camera: behind and above the avatar, following with damping. The child can turn
// it, and it stays there until the avatar walks. Then, 3 s after the last turn or steering, it eases back
// behind the avatar, or to where it is asked to look. It never goes into terrain.

export const DISTANCE = 9;
const PITCH = 0.5; // radians above the horizon
const IDLE = 3; // seconds
const MARGIN = 0.7; // how far in front of a wall the camera stops
const EYE = 1.2; // the point it looks at, above the avatar's feet
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const turnBy = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export interface CameraRig {
	/** Where the camera looks, as a unit direction on the ground (x, z): "forward" for the keys and the stick. */
	forward(): [number, number];
	/** Drag by pixels: the picture follows the finger. */
	orbit(dx: number, dy: number): void;
	/** Turns at once to look straight along the island (−z), as in a new world. */
	straight(): void;
	/** Looks towards a point on the ground instead of the avatar's way (null: the avatar's way again). */
	face(at: readonly number[] | null): void;
	/**
	 * `away`: how far back it stands, for something bigger than the avatar. `inside`: how much of that
	 * is still in the thing it looks at, whose own walls are not in the way. `tilt`: how much higher
	 * it stands than the child has set it (radians).
	 */
	update(
		dt: number,
		feet: readonly number[],
		avatarYaw: number,
		steering: boolean,
		away?: number,
		inside?: number,
		tilt?: number
	): void;
}

export function createCameraRig(camera: PerspectiveCamera, world: World): CameraRig {
	let yaw = Math.PI * 2; // the camera's angle round the avatar; Math.PI + the avatar's initial Math.PI
	let pitch = PITCH;
	let distance = DISTANCE;
	let idle = IDLE;
	let held = false; // the child turned it, and stands still
	let toward: readonly number[] | null = null;
	let was: readonly number[] = [];
	let focus: [number, number, number] | null = null;

	return {
		forward: () => [-Math.sin(yaw), -Math.cos(yaw)],
		orbit(dx, dy) {
			yaw -= dx * 0.006;
			pitch = Math.min(1.25, Math.max(0.12, pitch + dy * 0.005));
			idle = 0;
			held = true;
		},
		straight() {
			yaw = Math.PI * 2;
			pitch = PITCH;
		},
		face(at) {
			toward = at;
			held = false;
		},
		update(dt, feet, avatarYaw, steering, away = DISTANCE, inside = 0, tilt = 0) {
			if (steering) idle = 0;
			else idle += dt;
			if (feet.some((v, i) => Math.abs(v - was[i]) > 0.001)) held = false;
			was = [...feet];
			const ahead = toward ? Math.atan2(toward[0] - feet[0], toward[2] - feet[2]) : avatarYaw;
			if (idle >= IDLE && !held) yaw += turnBy(yaw, ahead + Math.PI) * damp(1.6, dt);

			const goal = [feet[0], feet[1] + EYE, feet[2]] as const;
			if (!focus) focus = [...goal];
			for (let i = 0; i < 3; i++) focus[i] += (goal[i] - focus[i]) * damp(8, dt);

			const up = Math.max(0.05, pitch + tilt);
			const dir = [
				Math.sin(yaw) * Math.cos(up),
				Math.sin(up),
				Math.cos(yaw) * Math.cos(up)
			] as const;
			const edge = [0, 1, 2].map((i) => focus![i] + dir[i] * inside) as [number, number, number];
			const hit = castRay(world, edge, dir, away - inside);
			const room = hit ? Math.max(1, inside + hit.dist - MARGIN) : away;
			// Pulled in at once, so it never shows the inside of a block, and eased back out.
			distance = room < distance ? room : distance + (room - distance) * damp(3, dt);
			camera.position.set(
				focus[0] + dir[0] * distance,
				focus[1] + dir[1] * distance,
				focus[2] + dir[2] * distance
			);
			camera.lookAt(focus[0], focus[1], focus[2]);
		}
	};
}
