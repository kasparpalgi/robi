import { BoxGeometry, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { P1, type RaceKind, type Vec3 } from '#lib/shared/save.ts';
import { SIDE_COLORS, cellIn, widthOf } from '#lib/sim/course.ts';
import { createWorld } from '#lib/sim/island.ts';
import { HOME } from '#lib/sim/races/roads.ts';
import { startRace, type Race } from '#lib/sim/race.ts';
import { spawnRobots } from '#lib/sim/robots/walk.ts';
import {
	AIR,
	GRASS,
	ROCK,
	SAND,
	blockAt,
	buildingBlock,
	setBlock,
	setObject
} from '#lib/sim/world.ts';
import { avatarBody } from './avatarBody.ts';
import { FLOAT, boatBody } from './boat.ts';
import { palette } from './palette.ts';
import { planBody } from './preview.ts';
import { carriedBlock, carriedColor } from './race.ts';
import { robotBody } from './robots.ts';
import { SITS, carBody } from './rally/bodies.ts';
import { gate } from './rally/track.ts';
import { palm } from './sea/islets.ts';
import { jassuBody } from './sea/jassu.ts';

const HIGH = 6; // blocks: as much of the course as a picture shows

/** Where the child and the robot are in each picture: off the middle of the lane, up, and from the far end. */
const RUNNERS: Record<RaceKind, [number, number, number][]> = {
	tower: [
		[0, 1.2, 6], // over the step
		[0, 0, 8]
	],
	carrots: [
		[0, 0, 4],
		[0, 0, 7]
	],
	chest: [
		[0, 0, 8], // through the open gate
		[0, 0, 5]
	],
	boat: [
		[1, FLOAT, 12],
		[-1, FLOAT, 6]
	],
	rally: [
		[0, SITS.buggy, 41],
		[-1, SITS.buggy, 44]
	]
};

/** The goal: the child has nearly won, and the robot is still at work. */
export function raceBody(
	kind: RaceKind,
	me: { look: number; color: number }
): [Object3D, number[]] {
	const world = createWorld(1);
	spawnRobots(world);
	startRace(world, P1, kind, 0);
	const race = world.race as Race;
	const { game } = race;
	const from = kind === 'rally' ? game.depth - 14 : 0; // of a long road only the end
	const [width, depth] = [widthOf(game), game.depth - from];
	[race.sides[0].done, race.sides[1].done] = [4, 1];
	game.furnish?.(world, race); // the ripe carrots at the near end, where they show best
	if (kind === 'tower') {
		for (const [lane, height] of [4, 2].entries())
			for (let up = 0; up < height; up++) {
				const [x, y, z] = cellIn(race, lane, 0, 1);
				setBlock(world, [x, y + up, z], buildingBlock(SIDE_COLORS[lane], 3));
			}
		const flag = { id: 'race-flag', defId: 'flag', at: game.flag(race, 0) } as const;
		setObject(world, flag.id, { ...flag, rot: 0, size: 'M', colors: [] });
	}

	const [x0, y0, z0] = race.at;
	const blocks: [Vec3, number][] = [];
	for (let x = 0; x < width; x++)
		for (let z = 0; z < depth; z++)
			for (let y = -1; y < HIGH; y++) {
				const b = blockAt(world, x0 + x, y0 + y, z0 + from + z);
				if (b !== AIR && b < GRASS) blocks.push([[x, y, z], b]);
				if (y >= 0 && (b === SAND || b === ROCK)) blocks.push([[x, y, z], b === SAND ? 3 : 12]);
			}
	const objects = [...world.objects.values()]
		.filter((o) => o.id.startsWith('race-') && !o.id.startsWith('race-tree')) // palm trees instead
		.map((o) => ({ ...o, at: o.at.map((v, i) => v - race.at[i]) as unknown as Vec3 }));
	const body = planBody({ blocks, objects, box: { min: [0, 0, 0], max: [width, HIGH, depth] } });

	const [sea, road] = [kind === 'boat', kind === 'rally'];
	const ground = new Mesh(
		new BoxGeometry(width, 0.5, depth),
		new MeshStandardMaterial({
			color: sea ? palette.lake : road ? palette.dirt[0] : palette.grass[0]
		})
	);
	ground.position.set(width / 2, sea ? 0.6 : -0.26, depth / 2);
	body.add(ground);
	const runners = [avatarBody(me.look, me.color).group, robotBody(game.rival)];
	for (const [lane, runner] of runners.entries()) {
		const [off, up, dz] = RUNNERS[kind][lane];
		const [x, , z] = cellIn({ game, at: [0, 0, -from] }, lane, off, dz);
		if (kind !== 'carrots' && !road) {
			const block = carriedBlock(lane ? 1.6 : 1.95);
			block.material.color.setHex(carriedColor(kind, lane));
			block.visible = true;
			runner.add(block);
		}
		runner.position.set(x + 0.5, up, z + 0.5);
		runner.rotation.y = kind === 'chest' ? 0.4 : Math.PI - 0.6; // the way it runs, with a bit of the face
		if (sea) runner.add(boatBody(lane).boat);
		if (road) runner.add(carBody(race.cars[lane]).car.translateY(-SITS.buggy));
		runner.scale.setScalar(1.7);
		body.add(runner);
	}
	if (road)
		for (const lane of [0, 1])
			body.add(gate(lane, HOME, race.cars[lane].color).arch.translateZ(-from));
	if (sea) {
		const { jassu } = jassuBody();
		jassu.position.set(width / 2 + 2, 0.4, 9.5);
		jassu.rotation.y = -0.4;
		jassu.scale.setScalar(2.4);
		body.add(jassu);
		for (const x of [5.5, 11.5]) {
			const { tree } = palm(4);
			tree.position.set(x, 1, 1.5);
			body.add(tree);
		}
	}
	body.position.set(-width / 2, 0, -depth / 2);
	return [new Group().add(body), [width, 5, depth]];
}
