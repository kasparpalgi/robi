import {
	BufferGeometry,
	Float32BufferAttribute,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	Points,
	PointsMaterial
} from 'three';
import { SIZE } from '#lib/sim/world.ts';
import { FALLS } from '#lib/sim/voyage/isle.ts';
import type { createDrops } from '../sea/drops.ts';
import { add, box, mat, type V } from '../sea/parts.ts';

// What moves by itself on the second island: snow in the air, ice on the sea and the waterfall.

const FLAKES = 420;
const [WIDE, HIGH] = [34, 16]; // blocks: the box of snow round the player
const wrap = (v: number, size: number) => ((v % size) + size) % size;

/** Snow that falls round the player, wherever it is. */
export function createSnow() {
	const seeds = Array.from({ length: FLAKES }, () => [0, 1, 2, 3].map(() => Math.random()));
	const at = new Float32BufferAttribute(new Float32Array(FLAKES * 3), 3);
	const points = new Points(
		new BufferGeometry().setAttribute('position', at),
		new PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.9 })
	);
	points.frustumCulled = false;
	return {
		points,
		update([x, y, z]: readonly number[]) {
			const t = performance.now() / 1000;
			seeds.forEach(([a, b, c, d], i) => {
				const sway = Math.sin(t * (0.5 + d) + i) * 0.5;
				at.setXYZ(
					i,
					x - WIDE / 2 + wrap(a * WIDE + sway - x, WIDE),
					y - 3 + wrap(b * HIGH - t * (1 + d) - y, HIGH),
					z - WIDE / 2 + wrap(c * WIDE - z, WIDE)
				);
			});
			at.needsUpdate = true;
		}
	};
}

/** Ice floes and small icebergs all round, but not where the ship sails. */
export function createFloes() {
	const group = new Group();
	const [white, blue] = [mat(0xffffff), mat(0xbfe6f5)];
	const floes: Group[] = [];
	for (let i = 0; i < 26; i++) {
		const turn = i * 2.39996;
		const out = 38 + ((i * 7) % 24);
		const [x, z] = [SIZE[0] / 2 + Math.sin(turn) * out, SIZE[2] / 2 + Math.cos(turn) * out];
		if (z > SIZE[2] / 2 && Math.abs(x - SIZE[0] / 2) < 7) continue;
		const floe = new Group();
		const w = 1.6 + (i % 4) * 0.8;
		add(floe, box(w, 0.5, w * 0.8), white, [0, 0, 0]);
		if (i % 3 === 0) {
			add(floe, box(w * 0.6, 1.6, w * 0.5), blue, [0.1, 0.9, 0]);
			add(floe, box(w * 0.36, 0.9, w * 0.3), white, [0.2, 2, 0.1]);
		}
		floe.position.set(x, 1.6, z);
		floe.rotation.y = turn;
		floes.push(floe);
		group.add(floe);
	}
	return {
		group,
		update() {
			const t = performance.now() / 1000;
			floes.forEach((floe, i) => (floe.position.y = 1.6 + Math.sin(t * 0.9 + i) * 0.08));
		}
	};
}

const STREAKS = 40;
/** The waterfall in front of the cave: one can walk through it. `drops`: the spray at its foot. */
export function createFalls(drops: ReturnType<typeof createDrops>) {
	const { x, z, width, low, high } = FALLS;
	const tall = high - low;
	const water = new Mesh(
		box(width, tall, 0.3),
		new MeshStandardMaterial({ color: 0x9fdcf5, transparent: true, opacity: 0.78, roughness: 0.2 })
	);
	water.position.set(x + width / 2, low + tall / 2, z + 0.2);
	const streaks = new InstancedMesh(
		box(0.12, 1.3, 0.06),
		new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }),
		STREAKS
	);
	const matrix = new Matrix4();
	let due = 0;
	return {
		group: new Group().add(water, streaks),
		update(dt: number) {
			const t = performance.now() / 1000;
			for (let i = 0; i < STREAKS; i++) {
				const across = x + 0.1 + ((i * 0.618) % 1) * (width - 0.2);
				const y = low + 0.65 + wrap(i * 1.37 - t * (5 + (i % 3)), tall - 1.3);
				streaks.setMatrixAt(i, matrix.makeTranslation(across, y, z + 0.38));
			}
			streaks.instanceMatrix.needsUpdate = true;
			for (due += dt * 9; due > 1; due--) {
				const at: V = [x + Math.random() * width, low + 0.1, z + 0.5];
				drops.spray(at, 1, 0.8, 1.8, [0, 0.8]);
			}
		}
	};
}
