import {
	BufferGeometry,
	CylinderGeometry,
	Float32BufferAttribute,
	Group,
	IcosahedronGeometry,
	LineBasicMaterial,
	LineSegments,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	RingGeometry
} from 'three';
import { SIDE_COLORS } from '#lib/sim/course.ts';
import { RADIUS } from '#lib/sim/match/ball.ts';
import { FIELD, GOAL, grass, lineOf, middleOf } from '#lib/sim/match/field.ts';
import { palette } from '../palette.ts';
import { add, ball, mat, type V } from '../sea/parts.ts';

// What football is played with (sim/match/): the ball, the goals and the chalk on the grass. All from primitives.

const TALL = 2.1; // blocks: a goal
const POST = 0.09;
export const teamColor = (side: number) => palette.blocks[SIDE_COLORS[side]];

/** White, with twelve dark spots. */
export function footBall(): Group {
	const group = new Group();
	add(group, ball(RADIUS), mat(0xffffff, { flatShading: false }), [0, 0, 0]);
	const corners = new IcosahedronGeometry(RADIUS * 0.78, 0).getAttribute('position');
	const [dark, spot, seen] = [mat(0x2b2b3a), ball(0.115), new Set<string>()];
	for (let i = 0; i < corners.count; i++) {
		const at: V = [corners.getX(i), corners.getY(i), corners.getZ(i)];
		const key = at.map((v) => v.toFixed(2)).join();
		if (!seen.has(key)) add(group, spot, dark, at);
		seen.add(key);
	}
	return group;
}

/** The goal of a side in its colour, with the middle of its line at 0. The net is behind it, towards −x for side 0. */
export function goalBody(side: number): Group {
	const group = new Group();
	const paint = mat(teamColor(side));
	const [half, back] = [GOAL / 2, side ? 1 : -1];
	const post = new CylinderGeometry(POST, POST, TALL, 10);
	for (const z of [-half, half]) add(group, post, paint, [0, TALL / 2, z]);
	const bar = add(group, new CylinderGeometry(POST, POST, GOAL + 2 * POST, 10), paint, [
		0,
		TALL,
		0
	]);
	bar.rotation.x = Math.PI / 2;

	const lines: number[] = [];
	const line = (a: V, b: V) => lines.push(...a, ...b);
	const behind = back * 0.95;
	for (let z = -half; z <= half + 0.01; z += 0.5) {
		line([0, TALL, z], [behind, TALL * 0.75, z]);
		line([behind, TALL * 0.75, z], [behind, 0, z]);
	}
	for (let k = 0; k <= 4; k++) {
		const y = (TALL * 0.75 * k) / 4;
		line([behind, y, -half], [behind, y, half]);
		for (const z of [-half, half]) line([0, y, z], [behind, y, z]);
	}
	const net = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(lines, 3));
	const thread = new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
	group.add(new LineSegments(net, thread));
	return group;
}

/** The goals and the chalk of a field whose corner is at 0. */
export function fieldBody(): Group {
	const group = new Group();
	const { min, max } = grass([0, 0, 0]);
	const [x, , z] = middleOf([0, 0, 0]);
	const chalk = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
	const flat = (g: BufferGeometry, at: V) => {
		const mesh = new Mesh(g.rotateX(-Math.PI / 2), chalk);
		mesh.position.set(...at);
		group.add(mesh);
	};
	flat(new PlaneGeometry(0.12, max[2] - min[2]), [x, 0.02, z]);
	flat(new RingGeometry(1.7, 1.82, 40), [x, 0.02, z]);
	for (const side of [0, 1]) {
		const line = lineOf([0, 0, 0], side);
		flat(new PlaneGeometry(0.12, GOAL), [line, 0.02, z]);
		const goal = goalBody(side);
		goal.position.set(line, 0, z);
		group.add(goal);
	}
	return group;
}

/** Where the camera stands for the whole field to fit on the screen. */
export function fieldView(at: V, aspect: number) {
	const [x, y, z] = middleOf(at);
	const away = Math.max(15, 5.5 + (FIELD.width / 2 + 0.5) / (0.466 * aspect));
	return { at: [x, y - 0.6, z + 1.3], away, inside: FIELD.depth / 2 + 1 };
}
