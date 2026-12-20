import {
	BackSide,
	Color,
	DirectionalLight,
	Fog,
	HemisphereLight,
	Mesh,
	PCFShadowMap,
	PerspectiveCamera,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	WebGLRenderer
} from 'three';
import { SIZE, type World } from '#lib/sim/world.ts';
import { createObjects } from './objects.ts';
import { palette } from './palette.ts';
import { createTerrain } from './terrain.ts';

/** Draws the world into a canvas. Reads state only; never changes the world. */
export interface Renderer {
	start(): void;
	stop(): void;
	dispose(): void;
}

const CENTER = SIZE[0] / 2;

/** A big inside-out sphere, light blue at the horizon and deeper blue overhead. */
function createSky(): Mesh {
	const material = new ShaderMaterial({
		uniforms: {
			top: { value: new Color(palette.skyTop) },
			horizon: { value: new Color(palette.skyHorizon) }
		},
		vertexShader: `varying float vHeight;
			void main() {
				vHeight = normalize(position).y;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}`,
		fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying float vHeight;
			void main() {
				gl_FragColor = vec4(mix(horizon, top, pow(max(vHeight, 0.0), 0.6)), 1.0);
				#include <colorspace_fragment>
			}`,
		side: BackSide,
		depthWrite: false
	});
	const sky = new Mesh(new SphereGeometry(600, 32, 16), material);
	sky.position.set(CENTER, 0, CENTER);
	return sky;
}

function createSun(): DirectionalLight {
	const sun = new DirectionalLight(palette.sun, 3.2);
	sun.position.set(CENTER - 45, 55, CENTER + 10);
	sun.target.position.set(CENTER, 0, CENTER);
	sun.castShadow = true;
	sun.shadow.mapSize.set(1024, 1024);
	sun.shadow.radius = 4;
	sun.shadow.bias = -0.0005;
	sun.shadow.normalBias = 0.03;
	Object.assign(sun.shadow.camera, {
		left: -48,
		right: 48,
		top: 48,
		bottom: -48,
		near: 1,
		far: 200
	});
	return sun;
}

/** `onFrame` runs before each frame is drawn, with the real seconds since the last one. */
export function createRenderer(
	canvas: HTMLCanvasElement,
	world: World,
	onFrame: (dt: number) => void
): Renderer {
	const renderer = new WebGLRenderer({ canvas, antialias: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;

	const scene = new Scene();
	scene.fog = new Fog(palette.skyHorizon, 100, 450);
	const sun = createSun();
	scene.add(
		createSky(),
		sun,
		sun.target,
		new HemisphereLight(palette.hemiSky, palette.hemiGround, 1.0)
	);
	scene.add(...createTerrain(world), ...createObjects(world));

	// A low, three-quarter view, so the sky shows above the sea. Movement comes in task 004.
	const camera = new PerspectiveCamera(50, 1, 0.5, 1500);
	camera.position.set(CENTER - 26, 26, CENTER + 58);
	camera.lookAt(CENTER, 4, CENTER - 4);

	let width = 0;
	let height = 0;
	let last = 0;
	function frame(time: number) {
		onFrame(last ? (time - last) / 1000 : 0);
		last = time;
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (w !== width || h !== height) {
			width = w;
			height = h;
			renderer.setSize(w, h, false);
			camera.aspect = w / Math.max(h, 1);
			camera.updateProjectionMatrix();
		}
		renderer.render(scene, camera);
	}

	const stop = () => renderer.setAnimationLoop(null);
	return {
		start: () => renderer.setAnimationLoop(frame),
		stop,
		dispose() {
			stop();
			scene.traverse((o) => {
				if (!(o instanceof Mesh)) return;
				o.geometry.dispose();
				(Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
			});
			renderer.dispose();
		}
	};
}
