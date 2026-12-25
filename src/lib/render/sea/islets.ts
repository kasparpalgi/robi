import {
	BoxGeometry,
	Color,
	ConeGeometry,
	CylinderGeometry,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	SphereGeometry
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { palette } from '../palette.ts';
import { add, ball, box, mat, type V } from './parts.ts';

// The two islands of the speedboat race, round the shores of its course: sand, palm trees, a pier and a
// lighthouse each. Everything is measured from the corner of the course (13 × 18 blocks), and the middle is kept
// low, so that nothing is in front of the camera.

const [WIDTH, DEPTH] = [13, 18];
const TRUNK = mat(palette.trunk);

/** The columns of blocks of both islands: x, z and how many blocks high. The course's own shores are not among them. */
export function isletCells(): V[] {
	const cells: V[] = [];
	for (let x = -7; x < WIDTH + 7; x++)
		for (let out = 1; out <= 9; out++) {
			const wide = Math.abs(x + 0.5 - WIDTH / 2);
			const edge = Math.hypot(wide / 12.6, (out - 1) / 8.4) + 0.05 * Math.sin(x * 2.3 + out);
			if (edge > 1) continue;
			const hill = wide > 7.6 && Math.hypot((wide - 9) / 2.4, (out - 3) / 2.4) < 1;
			for (const z of [-out, DEPTH - 1 + out]) cells.push([x, z, hill ? 2 : 1]);
		}
	for (const x of [-3, -2, -1, WIDTH, WIDTH + 1, WIDTH + 2])
		// beside the shores of the course
		for (const z of [0, 1, DEPTH - 2, DEPTH - 1]) cells.push([x, z, 1]);
	return cells;
}

/** A palm tree with a bent trunk. Its crown sways: `crown` turns. */
export function palm(tall = 5) {
	const tree = new Group();
	const lean = 0.16;
	let [x, y] = [0, 0];
	for (let i = 0; i < tall; i++) {
		const a = lean * (i / 2);
		add(tree, new CylinderGeometry(0.15, 0.2, 0.62, 7), TRUNK, [x, y + 0.28, 0]).rotation.z = -a;
		[x, y] = [x + Math.sin(a) * 0.55, y + Math.cos(a) * 0.55];
	}
	const crown = new Group();
	crown.position.set(x, y, 0);
	for (let i = 0; i < 7; i++) {
		const leaf = new Group();
		const green = mat(palette.leaves[i % 3]);
		add(leaf, box(0.95, 0.08, 0.42), green, [0.5, 0.12, 0]).rotation.z = 0.2;
		add(leaf, box(0.95, 0.07, 0.32), green, [1.32, -0.03, 0]).rotation.z = -0.55;
		leaf.rotation.y = (i / 7) * Math.PI * 2;
		crown.add(leaf);
	}
	for (const [cx, cz] of [
		[0.2, 0.1],
		[-0.15, 0.18],
		[0, -0.2]
	])
		add(crown, ball(0.15), mat(0x7a5230), [cx, -0.08, cz]);
	tree.add(crown);
	return { tree, crown };
}

/** A striped lighthouse with a light that turns. */
function lighthouse(color: number) {
	const house = new Group();
	const [paint, white] = [mat(color), mat(0xfffaf0)];
	const at = (i: number) => 0.95 - i * 0.075;
	for (let i = 0; i < 6; i++)
		add(house, new CylinderGeometry(at(i + 1), at(i), 0.9, 14), i % 2 ? white : paint, [
			0,
			0.45 + i * 0.9,
			0
		]);
	add(house, new CylinderGeometry(0.85, 0.7, 0.18, 14), white, [0, 5.5, 0]);
	const glow = mat(0xffe98a, { emissive: 0xffd84a, emissiveIntensity: 1.2 });
	add(house, new CylinderGeometry(0.4, 0.4, 0.7, 12), glow, [0, 5.9, 0]);
	add(house, new ConeGeometry(0.65, 0.7, 14), paint, [0, 6.6, 0]);
	add(house, box(0.4, 0.75, 0.1), mat(0x7a5230), [0, 0.38, -0.95]);
	const beam = new Group();
	beam.position.y = 5.9;
	const ray = new MeshBasicMaterial({
		color: 0xfff0a8,
		transparent: true,
		opacity: 0.28,
		depthWrite: false,
		fog: false
	});
	for (const x of [-1, 1]) {
		const cone = new Mesh(new ConeGeometry(0.9, 7, 14, 1, true), ray);
		cone.position.x = x * 3.7;
		cone.rotation.z = (x * Math.PI) / 2;
		beam.add(cone);
	}
	house.add(beam);
	return { house, beam };
}

/** Planks on posts, out over the water between the two lanes. */
function pier(from: number, to: number) {
	const group = new Group();
	const [plank, dark] = [mat(0xc99a6b), mat(0x9a7048)];
	for (let z = from + 0.25; z < to; z += 0.5)
		add(group, box(1.5, 0.12, 0.44), plank, [WIDTH / 2, 1.14, z]);
	for (const x of [-0.62, 0.62])
		for (const z of [from + 0.3, to - 0.3])
			add(group, box(0.18, 1.5, 0.18), dark, [WIDTH / 2 + x, 0.65, z]);
	return group;
}
/** The rows of the course that a pier lies over, in the middle. */
export const underPier = (dz: number) => (dz >= 12 && dz < 15) || (dz >= 3 && dz < 5);

export function createIslets() {
	const group = new Group();
	const cells = isletCells().flatMap(([x, z, high]) =>
		Array.from({ length: high }, (_, y): V => [x, y, z])
	);
	const sand = new InstancedMesh(
		new RoundedBoxGeometry(1, 1, 1, 2, 0.08),
		new MeshStandardMaterial({ roughness: 0.9 }),
		cells.length
	);
	const [matrix, color] = [new Matrix4(), new Color()];
	cells.forEach(([x, y, z], i) => {
		sand.setMatrixAt(i, matrix.makeTranslation(x + 0.5, y + 0.5, z + 0.5));
		sand.setColorAt(i, color.setHex(palette.sand[Math.abs(x * 7 + z * 3 + y) % 2]));
	});
	sand.castShadow = sand.receiveShadow = true;
	group.add(sand, pier(12, 15), pier(3, 5));

	const crowns: Group[] = [];
	const plant = (at: V, tall: number, turn: number) => {
		const { tree, crown } = palm(tall);
		tree.position.set(...at);
		tree.rotation.y = turn;
		crowns.push(crown);
		group.add(tree);
	};
	const beams: Group[] = [];
	// Each island as it is seen from the sea: the lighthouse on one side, palm trees on the other.
	for (const [z, away, paint] of [
		[-0.5, -1, 0x4f8fe0],
		[DEPTH + 0.5, 1, 0xf0605a]
	]) {
		const { house, beam } = lighthouse(paint);
		const side = away > 0 ? -1 : 1;
		const mid = WIDTH / 2;
		house.position.set(mid + side * 9, 2, z + away * 2);
		if (away < 0) house.rotation.y = Math.PI;
		beams.push(beam);
		group.add(house);
		plant([mid - side * 8.6, 2, z + away * 2.4], 6, away);
		plant([mid - side * 10.4, 1, z + away * 0.6], 4, 2 + away);
		plant([mid + side * 7.2, 1, z + away * 5], 5, 3);
		for (const [i, x] of [-9.6, -7.8, 7.7, 10.6].entries())
			add(group, new SphereGeometry(0.4 + (i % 2) * 0.15, 6, 5), mat(palette.rock[i % 2]), [
				mid + x,
				1.1,
				z + away * (i % 2 ? -0.4 : 1.4)
			]);
	}
	const [cloth, stripe] = [mat(0xff8a8a), mat(0xfffaf0)];
	const shade = new Group(); // a parasol and a towel on the home island
	add(shade, new CylinderGeometry(0.05, 0.05, 2, 6), stripe, [0, 1, 0]);
	add(shade, new ConeGeometry(1.2, 0.6, 8), cloth, [0, 2.1, 0]);
	add(shade, new BoxGeometry(0.8, 0.06, 1.7), mat(0x6fd0c8), [1.2, 0.04, 0.2]);
	shade.position.set(WIDTH + 1.4, 1, DEPTH - 0.6);
	group.add(shade);

	for (const x of [5.5, 11.5]) plant([x, 1, 1.5], 3, 1); // where the course has its trees (races/boat.ts)

	return {
		group,
		update(t: number) {
			crowns.forEach((c, i) =>
				c.rotation.set(Math.sin(t * 1.3 + i) * 0.06, 0, Math.sin(t + i) * 0.07)
			);
			beams.forEach((b, i) => (b.rotation.y = t * 0.8 + i));
		}
	};
}
