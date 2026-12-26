import {
	BoxGeometry,
	CylinderGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	SphereGeometry,
	type BufferGeometry,
	type Object3D
} from 'three';
import type { RobotId } from '#lib/shared/save.ts';
import { planOf, waiting } from '#lib/sim/robots/buildJob.ts';
import { LOAD } from '#lib/sim/robots/jobs.ts';
import { siteOf } from '#lib/sim/robots/site.ts';
import { laid } from '#lib/sim/aside.ts';
import { inJam } from '#lib/sim/tag/tag.ts';
import type { GameEvent, Robot, World } from '#lib/sim/world.ts';
import { createVehicle } from './vehicle.ts';
import { palette } from './palette.ts';
import { jamCoat } from './quest/jam.ts';
import { carriedBlock, showCarried } from './race.ts';

// Kopp, Tilk and Piilu, built from primitives (doc/plan/01-product.md › The robots). They bob when
// idle, rock as they walk, work with an arm, a can or an eye, and wave when they speak.
// Reads the world; never changes it.

const mat = (color: number, glow = false) =>
	new MeshStandardMaterial({
		color,
		roughness: 0.55,
		flatShading: true,
		emissive: glow ? color : 0
	});
const DARK = mat(0x3b3b4f);
const SHRUG = 1.6; // seconds
const LOOK: Record<RobotId, number> = { kopp: 0xffd23f, tilk: 0x7cd67c, piilu: 0x6fb7ff };

function part(g: BufferGeometry, m: MeshStandardMaterial, x = 0, y = 0, z = 0, parent?: Object3D) {
	const mesh = new Mesh(g, m);
	mesh.position.set(x, y, z);
	mesh.castShadow = true;
	parent?.add(mesh);
	return mesh;
}

/** The body all three share, and the part each one works with (its `tool`). */
function model(id: RobotId) {
	const skin = mat(LOOK[id]);
	const body = new Group();
	part(new BoxGeometry(0.8, 0.6, 0.6), skin, 0, 0.55, 0, body);
	for (const x of [-0.25, 0.25]) part(new SphereGeometry(0.16, 10, 8), DARK, x, 0.16, 0, body); // wheels
	const tool = new Group();
	body.add(tool);
	if (id === 'tilk') {
		// A watering can for a head, which tips forward to water.
		tool.position.set(0, 0.9, 0);
		part(new CylinderGeometry(0.3, 0.3, 0.45, 14), skin, 0, 0.22, 0, tool);
		part(new CylinderGeometry(0.04, 0.07, 0.5, 8), skin, 0, 0.3, 0.38, tool).rotation.x = 1;
	} else {
		part(new BoxGeometry(0.62, 0.45, 0.5), skin, 0, 1.12, 0, body);
	}
	const eyes = id === 'tilk' ? [1.15, 0.31] : [1.15, 0.26];
	for (const x of [-0.12, 0.12])
		part(new SphereGeometry(0.06, 8, 6), DARK, x, eyes[0], eyes[1], body);
	if (id === 'kopp') {
		// A digger arm with a bucket, from the right shoulder.
		tool.position.set(0.48, 0.75, 0);
		part(new BoxGeometry(0.14, 0.14, 0.7), DARK, 0, 0, 0.3, tool);
		part(new BoxGeometry(0.34, 0.26, 0.24), mat(0x8a8a96), 0, -0.1, 0.68, tool);
	}
	if (id === 'piilu') {
		// A periscope eye that looks about.
		tool.position.set(0, 1.35, 0);
		part(new CylinderGeometry(0.05, 0.05, 0.45, 8), DARK, 0, 0.22, 0, tool);
		part(
			new CylinderGeometry(0.11, 0.11, 0.2, 12),
			mat(0xb8f0ff, true),
			0,
			0.45,
			0.08,
			tool
		).rotation.x = Math.PI / 2;
	}
	// A pile of blocks on the head while carrying one (Piilu).
	const load = new Group();
	LOAD.forEach((c, i) =>
		part(
			new BoxGeometry(0.3, 0.3, 0.3),
			mat(palette.blocks[c]),
			(i - 1) * 0.16,
			1.5 + (i % 2) * 0.28,
			0,
			load
		)
	);
	load.visible = false;
	body.add(load);
	return { body, tool, load };
}

/** A robot standing still, for its picture. */
export const robotBody = (id: RobotId): Group => model(id).body;

/** The pile Piilu brought: it shrinks as Kopp builds. */
function createPile() {
	const pile = new Group();
	const spots = [
		[0, 0, 0],
		[0.4, 0, 0.1],
		[0.2, 0.35, 0.05],
		[-0.3, 0, 0.3],
		[0.1, 0, -0.35]
	];
	spots.forEach(([x, y, z], i) =>
		part(new BoxGeometry(0.38, 0.38, 0.38), mat(palette.blocks[(i * 5) % 12]), x, y + 0.19, z, pile)
	);
	pile.visible = false;
	return pile;
}

export function createRobots(world: World) {
	const group = new Group();
	const pile = createPile();
	group.add(pile);
	const looks = new Map(
		world.robots.map((r) => {
			const m = model(r.id);
			const root = new Group();
			root.add(m.body);
			const block = carriedBlock(1.6); // in a race
			m.body.add(block);
			const jam = jamCoat(1.42); // in tag
			m.body.add(jam.coat);
			group.add(root);
			const vehicle = createVehicle(root);
			return [
				r.id,
				{ ...m, block, jam, vehicle, root, pos: [...r.pos], yaw: 0, wave: 0, shrug: 0 }
			];
		})
	);

	function draw(r: Robot, dt: number, t: number) {
		const look = looks.get(r.id);
		if (!look) return;
		const k = 1 - Math.exp(-dt * 25);
		const moved = [0, 1, 2].map((i) => (r.pos[i] - look.pos[i]) * k);
		moved.forEach((d, i) => (look.pos[i] += d));
		const speed = dt ? Math.hypot(moved[0], moved[2]) / dt : 0;
		const facing = r.aim
			? Math.atan2(r.aim[0] + 0.5 - look.pos[0], r.aim[2] + 0.5 - look.pos[2])
			: speed > 0.4
				? Math.atan2(moved[0], moved[2])
				: look.yaw;
		const turn = facing - look.yaw;
		look.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 10));
		look.root.position.set(...(look.pos as [number, number, number]));
		look.root.rotation.y = look.yaw;

		const walking = r.activity === 'walking' ? 1 : 0;
		const working = r.activity === 'working' ? 1 : 0;
		look.wave = Math.max(0, look.wave - dt);
		const waving = look.wave > 0 ? 1 : 0;
		const asleep = r.activity === 'charging' ? 0.25 : 1; // slow breathing while it charges
		look.body.position.y =
			Math.sin(t * 2.5 * asleep) * 0.03 + Math.abs(Math.sin(t * 10)) * 0.08 * (walking + waving);
		look.body.rotation.z = Math.sin(t * 10) * 0.07 * walking + Math.sin(t * 8) * 0.18 * waving;
		look.shrug = Math.max(0, look.shrug - dt);
		if (look.shrug) {
			// Up and down twice, with its head on one side.
			look.body.position.y = 0.16 * Math.sin((look.shrug / SHRUG) * Math.PI * 2) ** 2;
			look.body.rotation.z = 0.22 * Math.sin((look.shrug / SHRUG) * Math.PI);
		}
		const swing = Math.sin(t * 14) * working;
		if (r.id === 'kopp') look.tool.rotation.x = 0.2 + swing * 0.6 - waving * 1.4;
		if (r.id === 'tilk') look.tool.rotation.x = working * (0.45 + swing * 0.15);
		if (r.id === 'piilu') look.tool.rotation.y = Math.sin(t * (working ? 6 : 1.2)) * 1.2;
		look.vehicle.show(world, r.id, dt);
		showCarried(look.block, world, r.id);
		look.jam.cover(inJam(world, r.id) ? 0.6 : 0);
		if (world.race || laid(world)) return; // its job waits
		const job = r.queue[0];
		look.load.visible = job?.cap === 'transport' && job.step > 0;
		if (job?.cap === 'build' && !waiting(world, job)) showPile(job);
	}

	function showPile(job: NonNullable<Robot['queue'][0]>) {
		const plan = planOf(job);
		const left = 1 - job.step / (plan.blocks.length + plan.objects.length);
		const [x, y, z] = siteOf(plan.box).pile;
		pile.visible = true;
		pile.position.set(x + 0.5, y, z + 0.5);
		pile.scale.setScalar(0.4 + 0.6 * left);
	}

	return {
		group,
		update(dt: number) {
			const t = performance.now() / 1000;
			pile.visible = false;
			for (const r of world.robots) draw(r, dt, t);
		},
		/** A robot that speaks waves, or shrugs when there was nothing to do. */
		changed(events: GameEvent[]) {
			for (const e of events) {
				if (e.t === 'robotSays') looks.get(e.robot)!.wave = 1.5;
				if (e.t === 'shrug') Object.assign(looks.get(e.robot)!, { wave: 0, shrug: SHRUG });
			}
		}
	};
}
