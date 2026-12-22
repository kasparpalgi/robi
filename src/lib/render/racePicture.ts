import { BoxGeometry, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import type { Vec3 } from '#lib/shared/save.ts';
import type { Piece } from '#lib/sim/blueprints/index.ts';
import { DEPTH, SIDE_COLORS, STEP, WIDTH, laneOf, layCourse } from '#lib/sim/course.ts';
import { AIR, GRASS, blockAt, buildingBlock, emptyWorld } from '#lib/sim/world.ts';
import { avatarBody } from './avatar.ts';
import { palette } from './palette.ts';
import { planBody } from './preview.ts';
import { carriedBlock } from './race.ts';
import { robotBody } from './robots.ts';

/** The goal: the child's tower is ready, with its flag, and Kopp is still at work. */
export function raceBody(me: { look: number; color: number }): [Object3D, number[]] {
	const at: Vec3 = [20, 3, 20];
	const world = emptyWorld(1);
	layCourse(world, at);
	const blocks: [Vec3, number][] = [];
	for (let x = 0; x < WIDTH; x++)
		for (let z = 0; z < DEPTH; z++) {
			const b = blockAt(world, at[0] + x, at[1], at[2] + z);
			if (b !== AIR && b < GRASS) blocks.push([[x, 0, z], b]);
		}
	const here = [0, 1].map((lane) => laneOf([0, 0, 0], lane));
	for (const [lane, height] of [4, 2].entries())
		for (let y = 0; y < height; y++) {
			const [x, , z] = here[lane].tower;
			blocks.push([[x, y, z], buildingBlock(SIDE_COLORS[lane], 3)]);
		}
	const [tx, , tz] = here[0].tower;
	const flag = {
		defId: 'flag',
		at: [tx, 4, tz] as Vec3,
		rot: 0,
		size: 'M',
		colors: []
	} satisfies Piece;
	const max: Vec3 = [WIDTH, 7, DEPTH];
	const body = planBody({
		blocks,
		objects: [flag],
		box: { min: [0, 0, 0], max }
	});
	const ground = new Mesh(
		new BoxGeometry(WIDTH, 0.5, DEPTH),
		new MeshStandardMaterial({ color: palette.grass[0] })
	);
	ground.position.set(WIDTH / 2, -0.25, DEPTH / 2);
	const child = avatarBody(me.look, me.color);
	const runners: [Object3D, number, number, number][] = [
		[child.group, 0, 1.2, STEP + 0.5], // over the step
		[robotBody('kopp'), 1, 0, STEP + 2.5]
	];
	for (const [lane, [runner, , y, z]] of runners.entries()) {
		const block = carriedBlock(lane, lane ? 1.6 : 1.95);
		block.visible = true;
		runner.add(block);
		runner.position.set(here[lane].x, y, z);
		runner.rotation.y = Math.PI - 0.6; // towards the tower, with a bit of the face
		runner.scale.setScalar(1.3);
		body.add(runner);
	}
	body.add(ground);
	body.position.set(-WIDTH / 2, 0, -DEPTH / 2);
	return [new Group().add(body), [WIDTH, 5, DEPTH]];
}
