import {
	DirectionalLight,
	Group,
	HemisphereLight,
	PerspectiveCamera,
	type Object3D,
	Scene,
	Vector3,
	WebGLRenderer
} from 'three';
import { catalog } from '#lib/sim/catalog/index.ts';
import { blueprints, expand, type Plan } from '#lib/sim/blueprints/index.ts';
import { ROBOT_IDS } from '#lib/sim/robots/walk.ts';
import { buildBody } from './parts.ts';
import { planBody } from './preview.ts';
import { robotBody } from './robots.ts';
import { palette } from './palette.ts';

const SIZE = 192;
// What each object looks like in its picture: carrots grown, and the things with a light on.
const LIT = new Set(['flower', 'lamp', 'window', 'sandbox', 'coop']);

/**
 * One picture of every object in 🎠, every blueprint (`build.<id>`) and every robot (`robot.<id>`), as
 * data URLs: each is drawn once on an offscreen canvas.
 */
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
	/** Looks at the middle of a body from the front-left and above, far enough to see all of it. */
	function shoot(id: string, body: Object3D, size: readonly number[]) {
		scene.add(body);
		const middle = new Vector3(0, size[1] / 2, 0);
		const radius = Math.hypot(...size) / 2;
		camera.position
			.copy(middle)
			.add(new Vector3(0.8, 0.7, 1.1).normalize().multiplyScalar(radius * 3.6));
		camera.lookAt(middle);
		renderer.render(scene, camera);
		pictures[id] = canvas.toDataURL('image/png'); // right after the render, while the pixels are there
		scene.remove(body);
	}
	for (const def of Object.values(catalog).filter((d) => !d.hidden)) {
		const body = buildBody(def, [], { stage: 3, on: LIT.has(def.id) });
		shoot(def.id, new Group().add(body), def.footprint);
	}
	for (const id of Object.keys(blueprints)) {
		const plan = expand(id, {}, [0, 0, 0]) as Plan;
		const [w, h, d] = plan.box.max;
		const body = planBody(plan);
		body.position.set(-w / 2, 0, -d / 2);
		shoot(`build.${id}`, new Group().add(body), [w, h, d]);
	}
	for (const id of ROBOT_IDS) shoot(`robot.${id}`, robotBody(id), [1, 1.6, 1]);
	renderer.dispose();
	renderer.forceContextLoss();
	return pictures;
}
