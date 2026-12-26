import {
	BoxGeometry,
	CircleGeometry,
	Color,
	CylinderGeometry,
	DataTexture,
	Group,
	InstancedMesh,
	LinearFilter,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	RepeatWrapping,
	SRGBColorSpace,
	TorusGeometry
} from 'three';
import { SIDE_COLORS, widthOf } from '#lib/sim/course.ts';
import type { Race } from '#lib/sim/race.ts';
import { ARROWS, GATES, HOME, HUMP, MUD, TYRES, rally } from '#lib/sim/races/rally.ts';
import { palette } from '../palette.ts';
import { add, box, ease, mat, type V } from '../sea/parts.ts';
import { RISE } from './car.ts';

// The road of the rally (sim/races/rally.ts), drawn from the same numbers as its rules: everything is measured from the corner of the course.

const { lane: WIDE, depth: DEPTH } = rally;
const WIDTH = widthOf(rally);
const [RED, WHITE] = [0xf2545b, 0xfffaf0];
const LIFT = 5; // blocks that a gate goes up
/** The middle of the road of a lane. */
export const middle = (lane: number) => lane * WIDE + WIDE / 2 + 0.5;
const flat = (w: number, d: number) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2);

/** Instances of one shape at many places, each in its own colour. */
export function many(
	shape: InstancedMesh['geometry'],
	places: { at: Matrix4; color: number }[],
	more = {}
) {
	const mesh = new InstancedMesh(shape, mat(0xffffff, more), places.length);
	const color = new Color();
	places.forEach(
		({ at, color: c }, i) => (mesh.setMatrixAt(i, at), mesh.setColorAt(i, color.setHex(c)))
	);
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	return mesh;
}
const put = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

/** Packed earth, darker in the two ruts, with pebbles. */
function earth() {
	const [w, h] = [64, 64];
	const data = new Uint8Array(w * h * 4);
	for (let i = 0; i < w * h; i++) {
		const u = ((i % w) + 0.5) / w;
		const speck = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
		const rut = Math.max(0, 1 - Math.min(Math.abs(u - 0.43), Math.abs(u - 0.57)) / 0.035);
		const edge = Math.max(0, Math.abs(u - 0.5) * 2 - 0.82) / 0.18;
		const k = 1 - rut * 0.13 - edge * 0.12 + (speck - 0.5) * 0.07 + (speck > 0.985 ? 0.12 : 0);
		data.set(
			[214 * k, 170 * k, 122 * k, 255].map((v) => Math.min(255, v)),
			i * 4
		);
	}
	const map = new DataTexture(data, w, h);
	map.wrapT = RepeatWrapping;
	map.magFilter = map.minFilter = LinearFilter;
	map.colorSpace = SRGBColorSpace;
	map.repeat.set(1, 6);
	map.needsUpdate = true;
	return map;
}

function arrow(lane: number, { from, to, z }: (typeof ARROWS)[number]) {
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

function mud(lane: number) {
	const patch = new Group();
	const wet = mat(0x6b4a2f, { roughness: 0.12, flatShading: false });
	const shine = mat(0x8a6443, { roughness: 0.05, flatShading: false });
	const [w, d] = [MUD.to - MUD.from + 1, MUD.z[1] - MUD.z[0] + 1];
	for (let i = 0; i < 16; i++) {
		const r = 0.75 + ((i * 0.37) % 0.55);
		const x = MUD.from + r + ((i * 0.618) % 1) * (w - 2 * r);
		const z = MUD.z[0] + r + ((i * 0.382 + 0.2) % 1) * (d - 2 * r);
		const disc = add(patch, new CircleGeometry(r, 18).rotateX(-Math.PI / 2), wet, [
			middle(lane) - 0.5 + x,
			0.03 + i * 0.001,
			z
		]);
		disc.castShadow = false;
		disc.receiveShadow = true;
		if (i % 4) continue;
		add(patch, new CircleGeometry(r * 0.4, 14).rotateX(-Math.PI / 2), shine, [
			disc.position.x,
			0.055,
			z
		]).castShadow = false;
	}
	return patch;
}

/** The hump: two slopes with stripes, across the road. */
function hump(lane: number) {
	const hill = new Group();
	const slope = Math.atan2(RISE.high, RISE.long);
	const long = Math.hypot(RISE.high, RISE.long);
	for (const side of [-1, 1])
		for (let i = 0; i < 4; i++) {
			const down = (i + 0.5) / 4;
			const plank = add(hill, box(WIDE - 1, 0.12, long / 4), mat(i % 2 ? 0x3b3b4f : 0xffd23f), [
				middle(lane),
				RISE.high * (1 - down) - 0.05,
				HUMP.z + side * RISE.long * down
			]);
			plank.rotation.x = side * slope;
			plank.receiveShadow = true;
		}
	return hill;
}

/** Where a runner drives through: the finish is chequered. */
export function gate(lane: number, row: number, chequered: boolean) {
	const arch = new Group();
	const paint = mat(palette.blocks[SIDE_COLORS[lane]], {
		emissive: palette.blocks[SIDE_COLORS[lane]],
		emissiveIntensity: 0
	});
	const post = new CylinderGeometry(0.14, 0.18, 3.6, 8);
	const half = WIDE / 2 - 0.25;
	for (const x of [-half, half]) add(arch, post, mat(WHITE), [x, 1.8, 0]);
	if (chequered)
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

export function createTrack() {
	const group = new Group();
	const road = new MeshStandardMaterial({ map: earth(), roughness: 1 });
	const [kerbs, tyres]: { at: Matrix4; color: number }[][] = [[], []];
	for (const lane of [0, 1]) {
		const strip = new Mesh(flat(WIDE - 1, DEPTH - 2), road);
		strip.position.set(middle(lane), 0.01, DEPTH / 2);
		strip.receiveShadow = true;
		group.add(strip, mud(lane), hump(lane));
		for (let i = 0; i < 28; i++)
			// the line of the finish
			add(group, flat(0.5, 0.5), mat((i + Math.floor(i / 14)) % 2 ? 0x2f2f3a : WHITE), [
				middle(lane) - 3.25 + (i % 14) * 0.5,
				0.03,
				HOME + 0.25 + Math.floor(i / 14) * 0.5
			]).castShadow = false;
		for (const { from, to, z } of TYRES)
			for (let off = from; off <= to; off++)
				for (const up of [0, 1, 2])
					tyres.push({
						at: put(middle(lane) + off, 0.17 + up * 0.3, z + 0.5),
						color: (off + up) % 2 ? RED : WHITE
					});
	}
	for (let x = 0; x < WIDTH; x++)
		for (let z = 0; z < DEPTH; z++)
			if (x % WIDE === 0 || z === 0 || z === DEPTH - 1)
				kerbs.push({ at: put(x + 0.5, 0.12, z + 0.5), color: (x + z) % 2 ? RED : WHITE });
	const tyre = new TorusGeometry(0.31, 0.17, 7, 14).rotateX(Math.PI / 2);
	group.add(many(new BoxGeometry(0.7, 0.32, 0.96), kerbs, { roughness: 0.5 }), many(tyre, tyres));
	const rows = [...new Set(GATES)];
	const gates = [0, 1].flatMap((lane) => rows.map((row) => gate(lane, row, row === HOME)));
	const pads = [0, 1].flatMap((lane) => ARROWS.map((a) => arrow(lane, a)));
	group.add(...gates.map((g) => g.arch), ...pads.map((p) => p.pad));

	return {
		group,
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
