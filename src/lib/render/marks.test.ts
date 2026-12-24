import { PerspectiveCamera, Vector3 } from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { house } from '#lib/sim/blueprints/houses.ts';
import { walkTo } from '#lib/sim/rules.ts';
import { flatWorld, p1 } from '#lib/sim/testing.ts';
import { walk } from '#lib/sim/tick.ts';
import { GRASS, setBlock, setObject, type World } from '#lib/sim/world.ts';
import { approach } from '#lib/input/objects.ts';
import { createCameraRig } from './camera.ts';
import { createMarks } from './marks.ts';
import { castRay, pickCell, pickObject, pickRobot } from './picking.ts';
import type { Renderer } from './scene.ts';

// The hand on the chest, tapped every 1.5 s, with the intro's house in the way (doc/todo/039).

const [W, H] = [1280, 720];
beforeAll(() => {
	vi.stubGlobal('innerWidth', W);
	vi.stubGlobal('innerHeight', H);
	vi.stubGlobal('document', { elementFromPoint: () => ({ tagName: 'CANVAS' }) });
});
afterAll(() => void vi.unstubAllGlobals());

/** What the renderer answers about the screen, with the real camera and the real picking. */
function screen(world: World) {
	const camera = new PerspectiveCamera(50, W / H, 0.5, 1500);
	const rig = createCameraRig(camera, world);
	const ray = (x: number, y: number) => {
		const o = camera.position;
		const d = new Vector3((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(camera).sub(o);
		return [world, [o.x, o.y, o.z], [d.x, d.y, d.z]] as const;
	};
	const renderer = {
		camera: rig,
		screenAt(at: readonly number[]) {
			const p = new Vector3(at[0], at[1], at[2]).project(camera);
			return p.z > 1 ? null : [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H];
		},
		pick: (x: number, y: number) => pickCell(...ray(x, y)),
		aim: (x: number, y: number) => castRay(...ray(x, y)),
		pickObject: (x: number, y: number) => pickObject(...ray(x, y)),
		pickRobot: (x: number, y: number) => pickRobot(...ray(x, y))
	} as unknown as Renderer;
	return { rig, renderer, camera };
}

/** Taps the hand until the chest is tapped. Returns false if it never is. */
function follow(world: World) {
	const { rig, renderer, camera } = screen(world);
	const where = createMarks(world, renderer);
	const chest = world.objects.get('chest')!;
	const player = p1(world);
	rig.face(chest.at.map((v) => v + 1)); // as render/scene.ts does for the step's target
	let yaw = Math.PI;
	for (let t = 0; t < 90 * 20; t++) {
		const [x, , z] = player.pos;
		walk(world, player);
		const [dx, dz] = [player.pos[0] - x, player.pos[2] - z];
		if (dx || dz) yaw = Math.atan2(dx, dz);
		rig.update(1 / 20, player.pos, yaw, false);
		camera.updateMatrixWorld();
		if (t % 30 !== 29) continue;
		const hand = where('object:chest');
		if (!hand) continue;
		// What input/taps.ts does with the walking tool.
		if (renderer.pickObject(...hand) === 'chest') {
			const d = Math.hypot(player.pos[0] - chest.at[0], player.pos[2] - chest.at[2]);
			if (d < 3) return true;
			walkTo(world, player, approach(chest));
		} else {
			const at = renderer.pick(...hand);
			if (at) walkTo(world, player, at);
		}
	}
	return false;
}

const HOUSE = { x: 28, z: 28 };
function withHouse(chest: [number, number]) {
	const world = flatWorld();
	world.robots = [];
	// A tap walks only above sea level (render/picking.ts): the ground is one block up.
	for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) setBlock(world, [x, 1, z], GRASS);
	for (const [[x, y, z], block] of house.generate(house.params.parse({})).blocks)
		setBlock(world, [HOUSE.x + x, 2 + y, HOUSE.z + z], block);
	setObject(world, 'chest', {
		id: 'chest',
		defId: 'chest',
		at: [chest[0], 2, chest[1]],
		rot: 0,
		size: 'M',
		colors: []
	});
	return world;
}

// The house stands on x and z 28–33. The child starts on one side of it, the chest is on the other.
const sides: [string, [number, number], [number, number]][] = [
	['north', [31, 25], [32, 37]],
	['south', [31, 37], [32, 24]],
	['west', [25, 31], [37, 30]],
	['east', [37, 31], [24, 30]]
];

test.each(sides)('from the %s the hand leads round the house', (_, start, chest) => {
	for (let dx = -2; dx <= 2; dx++) {
		const world = withHouse(chest);
		p1(world).pos = [start[0] + dx + 0.5, 2, start[1] + 0.5];
		expect(follow(world), `start ${start[0] + dx}, ${start[1]}`).toBe(true);
	}
});
