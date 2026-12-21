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
	Raycaster,
	SphereGeometry,
	Vector2,
	Vector3,
	WebGLRenderer
} from 'three';
import type { Rot, Size, Vec3 } from '#lib/shared/save.ts';
import type { ObjectDef } from '#lib/sim/catalog/index.ts';
import { objectBox } from '#lib/sim/collide.ts';
import { SIZE, type GameEvent, type World } from '#lib/sim/world.ts';
import { createAvatar } from './avatar.ts';
import { createCameraRig, type CameraRig } from './camera.ts';
import { createObjects } from './objects.ts';
import { castRay, pickCell, pickObject, type Hit } from './picking.ts';
import { palette } from './palette.ts';
import { createChunks, createSea } from './chunks.ts';
import { createGhost, createPuffs } from './ghost.ts';
import { createRobots } from './robots.ts';

/** Draws the world into a canvas. Reads state only; never changes the world. */
export interface Renderer {
	camera: CameraRig;
	/** The cell to walk to for a tap at these screen coordinates, if there is one. */
	pick(clientX: number, clientY: number): Vec3 | null;
	/** The block under a screen point, and the face that faces the viewer. */
	aim(clientX: number, clientY: number): Hit | null;
	/** Shows the ghost block at a cell (a colour), or hides it. */
	ghost(cell: Vec3 | null, color?: number): void;
	puff(cell: Vec3): void;
	/** The object under a screen point, if one is nearer than the ground. */
	pickObject(clientX: number, clientY: number): string | null;
	/** Where an object is on the screen (client pixels), or null when it is behind the camera. */
	screenOf(id: string): [number, number] | null;
	/** Rings an object on the ground (or none). */
	select(id: string | null): void;
	/** A see-through copy of an object about to be placed (null hides it). */
	preview(def: ObjectDef | null, at: Vec3, rot: Rot, size: Size, ok: boolean): void;
	/** The world's events from this frame: changed blocks are redrawn. */
	changed(events: GameEvent[]): void;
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

/**
 * `onFrame` runs before each frame is drawn, with the real seconds since the last one. It returns
 * whether the player is steering, which keeps the camera from swinging back behind the avatar.
 */
export function createRenderer(
	canvas: HTMLCanvasElement,
	world: World,
	onFrame: (dt: number) => boolean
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
	const chunks = createChunks(world);
	const objects = createObjects(world);
	const ghost = createGhost();
	const puffs = createPuffs();
	scene.add(chunks.group, createSea(), ghost.mesh, objects.group);
	const avatar = createAvatar(world);
	const robots = createRobots(world);
	scene.add(avatar.group, avatar.ring, robots.group);

	const camera = new PerspectiveCamera(50, 1, 0.5, 1500);
	const rig = createCameraRig(camera, world);
	const raycaster = new Raycaster();

	let width = 0;
	let height = 0;
	let last = 0;
	function frame(time: number) {
		const dt = last ? (time - last) / 1000 : 0;
		last = time;
		const steering = onFrame(dt);
		chunks.flush();
		puffs.update(dt);
		objects.update(dt);
		avatar.update(dt);
		robots.update(dt);
		rig.update(dt, avatar.pos, avatar.yaw, steering);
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

	function ray(
		clientX: number,
		clientY: number
	): [[number, number, number], [number, number, number]] {
		const box = canvas.getBoundingClientRect();
		raycaster.setFromCamera(
			new Vector2(
				((clientX - box.left) / box.width) * 2 - 1,
				1 - ((clientY - box.top) / box.height) * 2
			),
			camera
		);
		const { origin: o, direction: d } = raycaster.ray;
		return [
			[o.x, o.y, o.z],
			[d.x, d.y, d.z]
		];
	}

	const stop = () => renderer.setAnimationLoop(null);
	return {
		camera: rig,
		pick(clientX, clientY) {
			const [o, d] = ray(clientX, clientY);
			return pickCell(world, o, d);
		},
		aim(clientX, clientY) {
			const [o, d] = ray(clientX, clientY);
			return castRay(world, o, d);
		},
		ghost: ghost.show,
		puff: (cell) => puffs.spawn(cell, scene),
		pickObject(clientX, clientY) {
			const [o, d] = ray(clientX, clientY);
			return pickObject(world, o, d);
		},
		screenOf(id) {
			const obj = world.objects.get(id);
			if (!obj) return null;
			const { min, max } = objectBox(obj);
			const p = new Vector3(
				(min[0] + max[0]) / 2,
				min[1] + Math.min(max[1] - min[1], 3) / 2,
				(min[2] + max[2]) / 2
			).project(camera);
			if (p.z > 1) return null;
			const box = canvas.getBoundingClientRect();
			return [box.left + ((p.x + 1) / 2) * box.width, box.top + ((1 - p.y) / 2) * box.height];
		},
		select: objects.select,
		preview: objects.preview,
		changed(events) {
			chunks.changed(events);
			objects.apply(events);
			robots.changed(events);
		},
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
