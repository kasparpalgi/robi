import { PerspectiveCamera, Vector3, type Scene, type WebGLRenderer } from 'three';
import type { Box } from '#lib/sim/collide.ts';

// Pictures of what was built today, for the end of a session: the scene from a second camera,
// drawn into the game's canvas and copied out at once, before the frame itself is drawn over it.

const W = 400;
const H = 300;

export function createPhotographer(renderer: WebGLRenderer, scene: Scene) {
	const camera = new PerspectiveCamera(45, W / H, 0.5, 600);
	const out = document.createElement('canvas');
	out.width = W;
	out.height = H;
	const ctx = out.getContext('2d')!;
	const middle = new Vector3();

	/** A picture of a box, from the front-right and above, far enough to see all of it. */
	return (box: Box): string => {
		const { min, max } = box;
		middle.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
		const radius = Math.max(2, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2);
		camera.position
			.copy(middle)
			.add(new Vector3(0.7, 0.6, 1).normalize().multiplyScalar(radius * 2.8));
		camera.lookAt(middle);
		const canvas = renderer.domElement;
		// The middle of the canvas in the picture's shape.
		const scale = Math.min(canvas.width / W, canvas.height / H);
		const [w, h] = [W * scale, H * scale];
		camera.aspect = canvas.width / canvas.height;
		camera.updateProjectionMatrix();
		renderer.render(scene, camera);
		ctx.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, W, H);
		return out.toDataURL('image/jpeg', 0.85);
	};
}
