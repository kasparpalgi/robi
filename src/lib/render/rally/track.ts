import {
	BoxGeometry,
	CircleGeometry,
	CylinderGeometry,
	DataTexture,
	Group,
	LinearFilter,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	RepeatWrapping,
	SRGBColorSpace
} from 'three';
import type { RoadKind } from '#lib/shared/garage.ts';
import { colorOf, widthOf } from '#lib/sim/course.ts';
import type { Race } from '#lib/sim/race.ts';
import { rally } from '#lib/sim/races/rally.ts';
import { HOME, ROADS, bridgeOf, type Patch, type Road } from '#lib/sim/races/roads.ts';
import { palette } from '../palette.ts';
import { add, box, ease, mat, type V } from '../sea/parts.ts';
import { RISE } from './car.ts';
import { LOOKS, type Look } from './looks.ts';
import { many, middle } from './parts.ts';
import { bridge, walls } from './walls.ts';

// A road of the rally, drawn from the same numbers as its rules (sim/races/roads.ts): everything is measured from the corner of the course.

const { lane: WIDE, depth: DEPTH } = rally;
const WIDTH = widthOf(rally);
const [RED, WHITE] = [0xf2545b, 0xfffaf0];
const LIFT = 5; // blocks that a gate goes up
const flat = (w: number, d: number) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2);

const put = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/** Packed earth, snow or sand, darker in the two ruts, with pebbles. A piece is 8 blocks long. */
function earth([red, green, blue]: Look['road']) {
	const [w, h] = [64, 64];
	const data = new Uint8Array(w * h * 4);
	for (let i = 0; i < w * h; i++) {
		const u = ((i % w) + 0.5) / w;
		const speck = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
		const rut = Math.max(0, 1 - Math.min(Math.abs(u - 0.43), Math.abs(u - 0.57)) / 0.035);
		const edge = Math.max(0, Math.abs(u - 0.5) * 2 - 0.82) / 0.18;
		const k = 1 - rut * 0.13 - edge * 0.12 + (speck - 0.5) * 0.07 + (speck > 0.985 ? 0.12 : 0);
		data.set(
			[red * k, green * k, blue * k, 255].map((v) => Math.min(255, v)),
			i * 4
		);
	}
	const map = new DataTexture(data, w, h);
	map.wrapT = RepeatWrapping;
	map.magFilter = map.minFilter = LinearFilter;
	map.colorSpace = SRGBColorSpace;
	map.needsUpdate = true;
	return map;
}

function arrow(lane: number, { from, to, z }: Patch) {
	const pad = new Group();
	const [w, d] = [to - from + 1, z[1] - z[0] + 1];
	pad.position.set(middle(lane) - 0.5 + (from + to + 1) / 2, 0, z[0] + d / 2);
	add(pad, box(w, 0.05, d), mat(0x35356b), [0, 0.03, 0]);
	const marks = [0.55, 0, -0.55].map((at) => {
		const glow = new MeshBasicMaterial({ color: 0x5affd8 });
		for (const side of [-1, 1])
			add(pad, box(0.95, 0.04, 0.22), glow, [side * 0.38, 0.075, at + 0.18]).rotation.y =
				side * -0.7;
		return glow;
	});
	return { pad, marks, lane };
}

/** Mud, ice or sand: round patches that run into each other, and some shine. */
function soft(lane: number, { from, to, z: rows }: Patch, look: Look['soft']) {
	const patch = new Group();
	const wet = mat(look.color, { roughness: 0.12, flatShading: false });
	const shine = mat(look.shine, { roughness: 0.05, flatShading: false });
	const [w, d] = [to - from + 1, rows[1] - rows[0] + 1];
	for (let i = 0; i < 4 + w * d * 0.6; i++) {
		const r = 0.7 + ((i * 0.37) % 0.3) + Math.min(0.25, d * 0.05);
		const x = middle(lane) - 0.5 + from + r + ((i * 0.618) % 1) * (w - 2 * r);
		const z = rows[0] + r + ((i * 0.382 + 0.2) % 1) * Math.max(0, d - 2 * r);
		const disc = add(patch, new CircleGeometry(r, 18).rotateX(-Math.PI / 2), wet, [
			x,
			0.03 + i * 0.001,
			z
		]);
		disc.castShadow = false;
		disc.receiveShadow = true;
		if (i % 4) continue;
		add(patch, new CircleGeometry(r * 0.4, 14).rotateX(-Math.PI / 2), shine, [
			x,
			0.055,
			z
		]).castShadow = false;
	}
	return patch;
}

/** The road of a lane, in one piece or two: a bridge is between them. */
function strips(road: Road, material: MeshStandardMaterial) {
	const gap = bridgeOf(road);
	const pieces = gap
		? [
				[1, gap[0]],
				[gap[1] + 1, DEPTH - 1]
			]
		: [[1, DEPTH - 1]];
	return pieces.map(([from, to]) => {
		const shape = flat(WIDE - 1, to - from);
		const uv = shape.getAttribute('uv');
		for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * (to - from)) / 8);
		const strip = new Mesh(shape, material);
		strip.position.set(0, 0.01, (from + to) / 2);
		strip.receiveShadow = true;
		return strip;
	});
}

/** The hump: two slopes with stripes, across the road. */
function hump(lane: number, at: number) {
	const hill = new Group();
	const slope = Math.atan2(RISE.high, RISE.long);
	const long = Math.hypot(RISE.high, RISE.long);
	for (const side of [-1, 1])
		for (let i = 0; i < 4; i++) {
			const down = (i + 0.5) / 4;
			const plank = add(hill, box(WIDE - 1, 0.12, long / 4), mat(i % 2 ? 0x3b3b4f : 0xffd23f), [
				middle(lane),
				RISE.high * (1 - down) - 0.05,
				at + side * RISE.long * down
			]);
			plank.rotation.x = side * slope;
			plank.receiveShadow = true;
		}
	return hill;
}

/** Where a runner drives through: the finish is chequered. */
export function gate(lane: number, row: number, color: number) {
	const arch = new Group();
	const hex = palette.blocks[color];
	const paint = mat(hex, { emissive: hex, emissiveIntensity: 0 });
	const post = new CylinderGeometry(0.14, 0.18, 3.6, 8);
	const half = WIDE / 2 - 0.25;
	for (const x of [-half, half]) add(arch, post, mat(WHITE), [x, 1.8, 0]);
	if (row === HOME)
		for (let i = 0; i < 30; i++)
			add(arch, box(0.5, 0.4, 0.16), mat((i + Math.floor(i / 15)) % 2 ? 0x2f2f3a : WHITE), [
				((i % 15) - 7) * 0.5,
				3.45 + Math.floor(i / 15) * 0.4,
				0
			]);
	else add(arch, box(WIDE - 0.4, 0.75, 0.2), paint, [0, 3.6, 0]);
	arch.position.set(middle(lane), 0, row + 0.5);
	return { arch, paint, lane, row };
}

export function createTrack(kind: RoadKind) {
	const group = new Group();
	const [road, look] = [ROADS[kind], LOOKS[kind]];
	const { gates: GATES, arrows } = road;
	const under = bridgeOf(road);
	const material = new MeshStandardMaterial({ map: earth(look.road), roughness: 1 });
	const kerbs: { at: Matrix4; color: number }[] = [];
	for (const lane of [0, 1]) {
		for (const strip of strips(road, material)) group.add(strip.translateX(middle(lane)));
		group.add(...road.soft.at.map((at) => soft(lane, at, look.soft)), hump(lane, road.hump));
		for (let i = 0; i < 28; i++)
			// the line of the finish
			add(group, flat(0.5, 0.5), mat((i + Math.floor(i / 14)) % 2 ? 0x2f2f3a : WHITE), [
				middle(lane) - 3.25 + (i % 14) * 0.5,
				0.03,
				HOME + 0.25 + Math.floor(i / 14) * 0.5
			]).castShadow = false;
	}
	for (let x = 0; x < WIDTH; x++)
		for (let z = 0; z < DEPTH; z++)
			if (under && z >= under[0] && z <= under[1]) continue;
			else if (x % WIDE === 0 || z === 0 || z === DEPTH - 1)
				kerbs.push({ at: put(x + 0.5, 0.12, z + 0.5), color: (x + z) % 2 ? RED : WHITE });
	group.add(many(new BoxGeometry(0.7, 0.32, 0.96), kerbs, { roughness: 0.5 }));
	group.add(...walls(road), bridge(road));
	const rows = [...new Set(GATES)];
	const gates = [0, 1].flatMap((lane) => rows.map((row) => gate(lane, row, 0)));
	const pads = [0, 1].flatMap((lane) => arrows.map((a) => arrow(lane, a)));
	group.add(...gates.map((g) => g.arch), ...pads.map((p) => p.pad));

	return {
		group,
		/** The gates in the colours of the cars. */
		paint(race: Race) {
			for (const { paint, lane } of gates) {
				paint.color.setHex(palette.blocks[colorOf(race, lane)]);
				paint.emissive.copy(paint.color);
			}
		},
		/**
		 * `t`: seconds. `car`: how far from the far end the child's car is. Once it is through, a gate goes up out of the camera's way.
		 * The gate a runner drives to next shines, and the arrows point the way it goes.
		 */
		update(dt: number, t: number, race: Race, car: number) {
			const home = race.game.goalOf(race, 0)[2] - race.at[2] > car;
			for (const { arch, paint, lane, row } of gates) {
				const next = race.step !== 'over' && GATES[race.sides[lane].done % GATES.length] === row;
				paint.emissiveIntensity = next ? 0.45 + 0.35 * Math.sin(t * 7) : 0;
				const behind = home ? car - row - 0.5 : row + 0.5 - car;
				const up = race.step === 'run' && behind > 0 && behind < 12 ? LIFT : 0;
				arch.position.y += (up - arch.position.y) * ease(up ? 9 : 4, dt);
				arch.scale.y = next ? 1 + 0.03 * Math.sin(t * 7) : 1;
			}
			for (const { pad, marks, lane } of pads) {
				pad.rotation.y = race.sides[lane].done % GATES.length > 2 ? Math.PI : 0;
				for (const [i, glow] of marks.entries())
					glow.color.setHSL(0.45, 1, 0.38 + 0.34 * Math.max(0, Math.sin(t * 9 - i * 1.3)));
			}
		}
	};
}

/** Where a gate's sparks fly from. */
export const gateAt = (lane: number, row: number, side: number): V => [
	middle(lane) + side * 3.4,
	3.2,
	row + 0.5
];
