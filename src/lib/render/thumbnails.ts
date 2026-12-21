import {
	DirectionalLight,
	Group,
	HemisphereLight,
	PerspectiveCamera,
	Scene,
	Vector3,
	WebGLRenderer
} from 'three';
import { catalog } from '#lib/sim/catalog/index.ts';
import { buildBody } from './parts.ts';
import { palette } from './palette.ts';

const SIZE = 192;
// What each object looks like in its picture: carrots grown, and the things with a light on.
const LIT = new Set(['flower', 'lamp', 'window', 'sandbox', 'coop']);

/** One picture of every object in 🎠, as data URLs: each is drawn once on an offscreen canvas. */
export function renderThumbnails(): Record<string, string> {
	const canvas = document.createElement('canvas');
	const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
	renderer.setSize(SIZE, SIZE, false);
	const scene = new Scene();
	const sun = new DirectionalLight(palette.sun, 3);
	sun.position.set(-3, 6, 4);
	scene.add(sun, new HemisphereLight(palette.hemiSky, palette.hemiGround, 1.2));
	const camera = new PerspectiveCamera(30, 1, 0.1, 100);

	const pictures: Record<string, string> = {};
	for (const def of Object.values(catalog).filter((d) => !d.hidden)) {
		const body = buildBody(def, [], { stage: 3, on: LIT.has(def.id) });
		const holder = new Group().add(body);
		scene.add(holder);
		// Look at the middle of the object from the front-left and above, far enough to see all of it.
		const [fx, fy, fz] = def.footprint;
		const middle = new Vector3(0, fy / 2, 0);
		const radius = Math.hypot(fx, fy, fz) / 2;
		camera.position
			.copy(middle)
			.add(new Vector3(0.8, 0.7, 1.1).normalize().multiplyScalar(radius * 3.6));
		camera.lookAt(middle);
		renderer.render(scene, camera);
		pictures[def.id] = canvas.toDataURL('image/png'); // right after the render, while the pixels are there
		scene.remove(holder);
	}
	renderer.dispose();
	renderer.forceContextLoss();
	return pictures;
}
