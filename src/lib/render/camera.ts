import type { PerspectiveCamera } from 'three';
import type { World } from '#lib/sim/world.ts';
import { castRay } from './picking.ts';

// The third-person camera: behind and above the avatar, following with damping. Dragging orbits it;
// after 3 s without a drag or steering it eases back behind the avatar. It never goes into terrain.

const DISTANCE = 9;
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
	/**
	 * `away`: how far back it stands, for something bigger than the avatar. `inside`: how much of that
	 * is still in the thing it looks at, whose own walls are not in the way.
	 */
	update(
		dt: number,
		feet: readonly number[],
		avatarYaw: number,
		steering: boolean,
		away?: number,
		inside?: number
	): void;
}

export function createCameraRig(camera: PerspectiveCamera, world: World): CameraRig {
	let yaw = Math.PI * 2; // the camera's angle round the avatar; Math.PI + the avatar's initial Math.PI
	let pitch = PITCH;
	let distance = DISTANCE;
	let idle = IDLE;
	let focus: [number, number, number] | null = null;

	return {
		forward: () => [-Math.sin(yaw), -Math.cos(yaw)],
		orbit(dx, dy) {
			yaw -= dx * 0.006;
			pitch = Math.min(1.25, Math.max(0.12, pitch + dy * 0.005));
			idle = 0;
		},
		update(dt, feet, avatarYaw, steering, away = DISTANCE, inside = 0) {
			if (steering) idle = 0;
			else idle += dt;
			if (idle >= IDLE) yaw += turnBy(yaw, avatarYaw + Math.PI) * damp(1.6, dt);

			const goal = [feet[0], feet[1] + EYE, feet[2]] as const;
			if (!focus) focus = [...goal];
			for (let i = 0; i < 3; i++) focus[i] += (goal[i] - focus[i]) * damp(8, dt);

			const dir = [
				Math.sin(yaw) * Math.cos(pitch),
				Math.sin(pitch),
				Math.cos(yaw) * Math.cos(pitch)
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
