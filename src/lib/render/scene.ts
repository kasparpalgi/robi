import {
	Mesh,
	PCFShadowMap,
	PerspectiveCamera,
	Scene,
	Raycaster,
	Vector2,
	Vector3,
	WebGLRenderer
} from 'three';
import { me, myPlayer } from '#lib/me.ts';
import { P1, type RobotId, type Rot, type Size, type Vec3 } from '#lib/shared/save.ts';
import type { Plan } from '#lib/sim/blueprints/index.ts';
import type { ObjectDef } from '#lib/sim/catalog/index.ts';
import { laid } from '#lib/sim/aside.ts';
import { objectBox, type Box } from '#lib/sim/collide.ts';
import { sledding } from '#lib/sim/voyage/sled.ts';
import type { Race } from '#lib/sim/race.ts';
import { rideOf } from '#lib/sim/races/types.ts';
import { SIZE, type GameEvent, type World } from '#lib/sim/world.ts';
import { createAvatars, createFriend } from './avatar.ts';
import { createCameraRig, DISTANCE, type CameraRig } from './camera.ts';
import { createFlyIn } from './flyIn.ts';
import { createPhotographer } from './photo.ts';
import { createMeadow } from './meadow.ts';
import { createObjects } from './objects.ts';
import {
	castRay,
	pickAnimal,
	pickCell,
	pickObject,
	pickRobot,
	pickSea,
	type Hit
} from './picking.ts';
import { createPlanPreview, viewOf } from './preview.ts';
import { createChunks, type Drawn } from './chunks.ts';
import { createClouds } from './clouds.ts';
import { createGhost, createPuffs } from './ghost.ts';
import { createAnimals } from './animals.ts';
import { createQuestView } from './quest/index.ts';
import { createMatchView } from './match/index.ts';
import { createTagView } from './tag/index.ts';
import { createVoyageView } from './voyage/index.ts';
import { createRides } from './rides.ts';
import { createRobots } from './robots.ts';
import { createSky } from './sky.ts';
import { courseView } from './race.ts';
import { createRally } from './rally/index.ts';
import { createSeaRace } from './sea/index.ts';
import { createWater } from './sea/water.ts';
import { createSparkles } from './sparkles.ts';
import { createStands } from './stands.ts';
import { createSteps } from './steps.ts';

const ADMIRE = 4; // seconds
const VIEW = 50; // degrees
const SEA_LEVEL = 1.55; // the sea floor's top is at 1 and the beach's at 2
const RIDE_VIEW = 12; // blocks: the camera steps back from a car

/** Do they sit in boats or cars in this race? */
const rides = (race: World['race']): race is Race =>
	race !== null && rideOf(race.game) !== undefined;

/** The point between the two who play at this computer, and how far they are from it and each other. Alone: the avatar itself. */
function between(own: Vec3, mate: Vec3 | undefined) {
	if (!mate) return { at: own, apart: null };
	const at = [(own[0] + mate[0]) / 2, Math.max(own[1], mate[1]), (own[2] + mate[2]) / 2];
	return { at, apart: Math.hypot(own[0] - mate[0], own[2] - mate[2]) };
}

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
	/** The robot under a screen point, if nothing is in front of it. */
	pickRobot(clientX: number, clientY: number): RobotId | null;
	/** What is covered in jam under a screen point, or a friend from the adventure (sim/quest/). */
	pickAnimal(clientX: number, clientY: number): string | null;
	/** An animal jumps for joy. */
	jump(id: string): void;
	/** Where an object is on the screen (client pixels), or null when it is behind the camera. */
	screenOf(id: string): [number, number] | null;
	/** Where a point of the world is on the screen, or null when it is behind the camera. */
	screenAt(at: readonly number[]): [number, number] | null;
	/** The camera's flight over the island (the first five minutes). */
	flyIn(): void;
	/** The sun goes down over 20 seconds, whatever the clock says (the end of a session). */
	sunset(): void;
	/** Pictures of boxes in the world, as data URLs, taken in the next frame. */
	photos(boxes: Box[]): Promise<string[]>;
	/** Rings an object on the ground (or none). */
	select(id: string | null): void;
	/** A see-through copy of an object about to be placed (null hides it). */
	preview(def: ObjectDef | null, at: Vec3, rot: Rot, size: Size, ok: boolean): void;
	/** A see-through build about to be ordered, red where it does not fit. The camera looks at it until it is null. */
	plan(plan: Plan | null, ok: boolean): void;
	/** The world's events from this frame: changed blocks are redrawn. */
	changed(events: GameEvent[]): void;
	start(): void;
	stop(): void;
	dispose(): void;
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
	const sky = createSky(world);
	scene.fog = sky.fog;
	scene.add(sky.group);
	const chunks = createChunks(world);
	const meadow = createMeadow(world);
	const seats = createRides(world); // the cars and boats that somebody sits in
	const objects = createObjects(world, seats);
	const ghost = createGhost();
	const puffs = createPuffs();
	const planned = createPlanPreview();
	const sea = createWater();
	sea.mesh.position.set(SIZE[0] / 2, SEA_LEVEL, SIZE[2] / 2);
	const clouds = createClouds();
	scene.add(
		chunks.group,
		meadow.group,
		sea.mesh,
		clouds.mesh,
		ghost.mesh,
		objects.group,
		planned.group
	);
	const avatars = createAvatars(world, seats);
	const friend = createFriend(world);
	const robots = createRobots(world);
	const animals = createAnimals(world);
	const stages = [createSeaRace(world), createRally(world)]; // the speedboats' own sea and islands, and the rally's forest
	const sparkles = createSparkles(world);
	const steps = createSteps(world, seats);
	const stands = createStands(world); // round a race on the meadow
	const quest = createQuestView(world);
	scene.add(
		avatars.group,
		friend.group,
		robots.group,
		animals.group,
		sparkles.mesh,
		steps.mesh,
		stands.group
	);
	const football = createMatchView(world);
	const tag = createTagView(world);
	const voyage = createVoyageView(world);
	scene.add(...stages.map((s) => s.group), quest.group, football.group, tag.group, voyage.group);

	const camera = new PerspectiveCamera(VIEW, 1, 0.5, 1500);
	const rig = createCameraRig(camera, world);
	const raycaster = new Raycaster();
	const fly = createFlyIn();
	const photo = createPhotographer(renderer, scene);
	let admired: (ReturnType<typeof viewOf> & { left: number }) | null = null; // a build the child asked for is ready
	let target: string | undefined; // what the intro is about: the camera turns to it
	let race: World['race'] = null; // the last one it turned to
	let over = false; // football or tag goes on, or everybody is on the second island
	let evening = -1; // -1: the clock's own sky; then up to 1 over 20 seconds
	const shots: { boxes: Box[]; done: (pictures: string[]) => void }[] = [];

	/** In the speedboat race there is only the sea, and in the rally only the forest: the island is not drawn. */
	function island(drawn: Drawn | null) {
		chunks.only(drawn);
		objects.only(drawn && ['race-flag']);
		sea.mesh.visible = animals.group.visible = meadow.group.visible = !drawn;
	}

	/** The picture gets wider while a car is pushed: it looks even faster. */
	function lens(dt: number, rush: number[]) {
		const wide = VIEW + 16 * Math.max(...rush);
		if (Math.abs(wide - camera.fov) < 0.05) return;
		camera.fov += (wide - camera.fov) * (1 - Math.exp(-dt * 5));
		camera.updateProjectionMatrix();
	}

	let width = 0;
	let height = 0;
	let last = 0;
	function frame(time: number) {
		const dt = last ? (time - last) / 1000 : 0;
		last = time;
		const pressed = onFrame(dt);
		const sleds = sledding(myPlayer(world));
		const steering = pressed && !sleds; // the keys do nothing on a sledge
		if (world.race !== race) {
			if (world.race) rig.straight();
			if (rides(world.race) || rides(race))
				island(stages.map((s) => s.drawn()).find(Boolean) ?? null);
			race = world.race;
		}
		if (laid(world) && !over) rig.straight(); // every page sees it from the same side
		over = laid(world) !== null;
		chunks.update(time / 1000);
		meadow.update(time / 1000);
		puffs.update(dt);
		seats.update(dt);
		objects.update(dt);
		avatars.update(dt);
		friend.update(dt);
		robots.update(dt);
		animals.update(dt);
		sparkles.update();
		if (evening >= 0) evening = Math.min(1, evening + dt / 20);
		if (admired && ((admired.left -= dt) < 0 || steering)) admired = null;
		const about = me === P1 ? world.intro?.target : undefined;
		if (about !== target) {
			target = about;
			const obj = target && world.objects.get(target);
			rig.face(obj ? obj.at.map((v) => v + 1) : null);
		}
		const avatar = avatars.mine();
		for (const stage of stages) stage.update(dt, avatar.pos, camera.aspect);
		stands.update(dt, avatar.pos);
		steps.update(dt, avatars.walkers(), sky.light());
		sea.update(time / 1000);
		clouds.update(time / 1000);
		quest.update(dt, avatar.pos);
		football.update(dt);
		tag.update(dt);
		voyage.update(dt, avatar.pos);
		sky.update(Math.max(evening, ...stages.map((s) => s.evening())));
		const ride = stages.map((s) => s.view()).find(Boolean);
		lens(
			dt,
			stages.map((s) => s.rush())
		);
		const field = football.look(camera.aspect) ?? tag.look(camera.aspect) ?? voyage.look();
		const look = courseView(world) ?? field ?? planned.look() ?? admired;
		if (ride) rig.update(dt, ride.at, ride.yaw, false, ride.away, ride.away, ride.tilt);
		else if (look) rig.update(dt, look.at, avatar.yaw, true, look.away, look.inside);
		else {
			const away = quest.away() ?? (myPlayer(world).seat || sleds ? RIDE_VIEW : DISTANCE);
			const { at, apart } = between(avatar.pos, avatars.mate()?.pos);
			// With two in the picture it does not swing round behind one of them.
			const still = steering || apart !== null;
			const [back, clear] = apart === null ? [0, 0] : [apart * 0.8, apart / 2 + 1];
			rig.update(dt, at, avatar.yaw, still, away + back, clear, voyage.tilt());
		}
		fly.update(camera, dt, [avatar.pos[0], avatar.pos[1] + 1.2, avatar.pos[2]]);
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (w !== width || h !== height) {
			width = w;
			height = h;
			renderer.setSize(w, h, false);
			camera.aspect = w / Math.max(h, 1);
			camera.updateProjectionMatrix();
		}
		for (const { boxes, done } of shots.splice(0)) done(boxes.map(photo));
		renderer.render(scene, camera);
	}

	function screenAt(at: readonly number[]): [number, number] | null {
		const p = new Vector3(at[0], at[1], at[2]).project(camera);
		if (p.z > 1) return null;
		const box = canvas.getBoundingClientRect();
		return [box.left + ((p.x + 1) / 2) * box.width, box.top + ((1 - p.y) / 2) * box.height];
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
			return rides(world.race) ? pickSea(world, world.race, o, d) : pickCell(world, o, d);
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
		pickRobot(clientX, clientY) {
			const [o, d] = ray(clientX, clientY);
			return pickRobot(world, o, d);
		},
		pickAnimal(clientX, clientY) {
			const [o, d] = ray(clientX, clientY);
			return pickAnimal(world, me, o, d);
		},
		jump: animals.jump,
		screenOf(id) {
			const obj = world.objects.get(id);
			if (!obj) return null;
			const { min, max } = objectBox(obj);
			return screenAt([
				(min[0] + max[0]) / 2,
				min[1] + Math.min(max[1] - min[1], 3) / 2,
				(min[2] + max[2]) / 2
			]);
		},
		screenAt,
		flyIn: fly.start,
		sunset: () => void (evening = Math.max(evening, 0)),
		photos: (boxes) => new Promise((done) => shots.push({ boxes, done })),
		select: objects.select,
		preview: objects.preview,
		plan: planned.show,
		changed(events) {
			chunks.changed(events);
			meadow.changed(events);
			stands.changed(events);
			seats.update(0); // who has just got in
			objects.apply(events);
			robots.changed(events);
			for (const stage of stages) stage.changed(events);
			quest.changed(events);
			football.changed(events);
			tag.changed(events);
			voyage.changed(events);
			for (const e of events) if (e.t === 'cleaned') animals.jump(e.id);
			// "Valmis! Vaata!": the camera turns to it for a while. The first five minutes have marks of their own.
			for (const e of events)
				if (e.t === 'built' && e.asked && !world.intro) admired = { ...viewOf(e), left: ADMIRE };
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
