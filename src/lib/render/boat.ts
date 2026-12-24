import {
	BoxGeometry,
	ConeGeometry,
	CylinderGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	SphereGeometry,
	type BufferGeometry,
	type Object3D
} from 'three';
import { SIDE_COLORS } from '#lib/sim/course.ts';
import type { Side } from '#lib/sim/race.ts';
import { logAt, spins } from '#lib/sim/races/boat.ts';
import type { World } from '#lib/sim/world.ts';
import { palette } from './palette.ts';

// The speedboat race (sim/races/boat.ts): the boats that the runners sit in, and Jassu and the logs in the sea.
// Reads the world; never changes it.

type V = [number, number, number];
export const FLOAT = 0.6; // how high a runner in a boat sits: the surface is at 0.85
const mat = (color: number, more = {}) =>
	new MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...more });

function add(
	to: Object3D,
	g: BufferGeometry,
	m: MeshStandardMaterial,
	at: V,
	scale: V = [1, 1, 1]
) {
	const mesh = new Mesh(g, m);
	mesh.position.set(...at);
	mesh.scale.set(...scale);
	mesh.castShadow = true;
	to.add(mesh);
	return mesh;
}
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const ball = (r: number) => new SphereGeometry(r, 12, 9);

/** A speedboat with its bow towards +z, in the colour of its lane. */
export function boatBody(lane = 0) {
	const boat = new Group();
	const paint = mat(palette.blocks[SIDE_COLORS[lane]], { roughness: 0.25 });
	const white = mat(0xfffaf0);
	const dark = mat(0x3b3b4f);
	for (const x of [-0.42, 0.42]) add(boat, box(0.16, 0.42, 1.2), paint, [x, 0.3, -0.1]);
	add(boat, box(0.9, 0.16, 1.2), white, [0, 0.12, -0.1]);
	add(boat, box(1, 0.42, 0.14), paint, [0, 0.3, -0.7]);
	const bow = new ConeGeometry(0.71, 0.8, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2);
	add(boat, bow, paint, [0, 0.3, 0.9], [1, 0.42, 1]);
	const glass = mat(0xd8f4ff, { transparent: true, opacity: 0.6 });
	add(boat, box(0.8, 0.32, 0.05), glass, [0, 0.62, 0.5]).rotation.x = -0.45;
	add(boat, box(0.3, 0.5, 0.26), dark, [0, 0.4, -0.88]); // the motor
	const foam = mat(0xffffff, { transparent: true, opacity: 0.75 });
	for (const x of [-0.3, 0, 0.3])
		add(boat, ball(0.2), foam, [x, 0.2, -1.2 - 0.2 * Math.abs(x)], [1, 0.6, 1.6]);
	return { boat, paint };
}

/** A runner's boat, hidden until it is in the race. Call `show` once the runner has been put in its place. */
export function createBoat(runner: Object3D) {
	const { boat, paint } = boatBody();
	boat.visible = false;
	runner.add(boat);
	return {
		show({ race }: World, who: Side['who'] | null) {
			const lane = race?.game.boat ? race.sides.findIndex((s) => s.who === who) : -1;
			boat.visible = lane >= 0;
			if (!race || lane < 0) return;
			paint.color.setHex(palette.blocks[SIDE_COLORS[lane]]);
			const t = performance.now() / 1000;
			runner.position.y += FLOAT + Math.sin(t * 3 + lane) * 0.04;
			if (race.step === 'run' && spins(race.sides[lane])) runner.rotation.y += t * 12;
		}
	};
}

/** Jassu, a Rottweiler: black, with a brown muzzle, eyebrows, chest and paws, and a red collar. He looks towards +z. */
export function jassuBody() {
	const jassu = new Group();
	const black = mat(0x2b2730);
	const brown = mat(0xb5682f);
	const dark = mat(0x111116, { roughness: 0.2 });
	add(jassu, ball(0.42), black, [0, 0.42, -0.35], [0.95, 0.85, 1.5]);
	add(jassu, ball(0.3), brown, [0, 0.42, 0.2], [0.9, 0.8, 0.6]); // the chest
	add(jassu, new CylinderGeometry(0.3, 0.32, 0.12, 12), mat(0xff5a5a), [0, 0.72, 0.14]).rotation.x =
		0.5;
	const head = new Group();
	head.position.set(0, 1.02, 0.3);
	add(head, ball(0.36), black, [0, 0, 0], [1.05, 0.95, 1]);
	add(head, box(0.36, 0.24, 0.34), brown, [0, -0.1, 0.36]);
	add(head, ball(0.08), dark, [0, 0.02, 0.55], [1.3, 0.9, 0.8]);
	add(head, box(0.16, 0.05, 0.2), mat(0xff8fa3), [0, -0.25, 0.44]).rotation.x = 0.4; // the tongue
	for (const x of [-1, 1]) {
		add(head, ball(0.06), dark, [x * 0.15, 0.1, 0.32]);
		add(head, ball(0.055), brown, [x * 0.15, 0.22, 0.28]);
		add(head, box(0.1, 0.3, 0.2), black, [x * 0.36, 0.06, -0.02]).rotation.z = x * 0.35;
		add(jassu, ball(0.12), brown, [x * 0.3, 0.25, 0.35]); // paws
	}
	const tail = add(jassu, box(0.09, 0.32, 0.09), black, [0, 0.85, -0.9]);
	jassu.add(head);
	return { jassu, head, tail };
}

/** What moves in the sea by itself. */
export function createSeaLife(world: World) {
	const group = new Group();
	const { jassu, head, tail } = jassuBody();
	jassu.scale.setScalar(1.4);
	const logs = [0, 1].map(() => {
		const log = new Group();
		add(log, new CylinderGeometry(0.28, 0.28, 1.6, 10), mat(palette.trunk), [0, 0, 0]);
		for (const y of [-0.81, 0.81])
			add(log, new CylinderGeometry(0.22, 0.22, 0.02, 10), mat(0xf0d2a4), [0, y, 0]);
		log.rotation.z = Math.PI / 2;
		return log;
	});
	group.add(jassu, ...logs);
	group.visible = false;
	let last = world.race;
	return {
		group,
		update(dt: number) {
			const { race } = world;
			group.visible = Boolean(race?.game.boat);
			const fresh = race !== last;
			last = race;
			if (!race || !group.visible) return;
			const t = performance.now() / 1000;
			const k = fresh ? 1 : 1 - Math.exp(-dt * 20);
			logs.forEach((log, lane) => {
				const [x, y, z] = logAt(race, lane);
				log.position.set(log.position.x + (x - log.position.x) * k, y + 0.85, z);
			});
			jassu.visible = Boolean(race.dog);
			if (!race.dog) return;
			const [x, y, z] = race.dog.pos;
			const [dx, dz] = [x - jassu.position.x, z - jassu.position.z];
			if (Math.hypot(dx, dz) > 0.02) {
				const turn = Math.atan2(dx, dz) - jassu.rotation.y;
				jassu.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8));
			}
			const j = Math.hypot(dx, dz) > 3 ? 1 : k; // the first time he is seen
			jassu.position.set(
				jassu.position.x + dx * j,
				y + 0.4 + Math.sin(t * 5) * 0.05,
				jassu.position.z + dz * j
			);
			head.rotation.z = Math.sin(t * 3) * 0.12;
			tail.rotation.z = Math.sin(t * 16) * 0.6;
		}
	};
}
