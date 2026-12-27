import { CylinderGeometry, Group, IcosahedronGeometry, Matrix4, TorusGeometry } from 'three';
import type { Road } from '#lib/sim/races/roads.ts';
import { bridgeOf } from '#lib/sim/races/roads.ts';
import { add, box, mat } from '../sea/parts.ts';
import { cactusShape } from './looks.ts';
import { many, middle } from './parts.ts';

// What stops a car on a road of the rally (`walls` in sim/races/roads.ts): stacks of tyres, snowballs and cactuses, and the ropes of a bridge.

const [RED, WHITE] = [0xf2545b, 0xfffaf0];
const put = (x: number, y: number, z: number, size = 1) =>
	new Matrix4().makeScale(size, size, size).setPosition(x, y, z);

export function walls(road: Road) {
	const [tyres, balls, cactuses]: { at: Matrix4; color: number }[][] = [[], [], []];
	for (const lane of [0, 1])
		for (const { is, from, to, z } of road.walls)
			for (let off = from; off <= to; off++) {
				const [x, row] = [middle(lane) + off, z[0] + 0.5];
				if (is === 'tyres')
					for (const up of [0, 1, 2])
						tyres.push({ at: put(x, 0.17 + up * 0.3, row), color: (off + up) % 2 ? RED : WHITE });
				if (is === 'snow')
					for (const [up, size] of [
						[0.35, 0.56],
						[1.0, 0.38]
					])
						balls.push({ at: put(x, up, row, size), color: off % 2 ? 0xffffff : 0xdcecfb });
				if (is === 'cactus') cactuses.push({ at: put(x, 0, row, 0.85), color: 0x4bab6c });
			}
	const tyre = new TorusGeometry(0.31, 0.17, 7, 14).rotateX(Math.PI / 2);
	const ball = new IcosahedronGeometry(1, 2);
	return [
		{ shape: tyre, places: tyres },
		{ shape: ball, places: balls },
		{ shape: cactusShape, places: cactuses }
	].flatMap(({ shape, places }) => (places.length ? [many(shape, places)] : []));
}

/** The planks and ropes over a canyon. */
export function bridge(road: Road) {
	const group = new Group();
	const rows = bridgeOf(road);
	if (!rows) return group;
	const [from, long] = [rows[0], rows[1] + 1 - rows[0]];
	const [wood, rope] = [mat(0xb9824f), mat(0xf0dcae)];
	const sag = (k: number) => Math.sin(k * Math.PI) * 0.12;
	const planks: { at: Matrix4; color: number }[] = [];
	for (const lane of [0, 1]) {
		const count = Math.round(long / 0.4);
		for (let i = 0; i < count; i++) {
			const k = (i + 0.5) / count;
			planks.push({
				at: put(middle(lane), -0.07 - sag(k), from + k * long),
				color: [0xc08a55, 0xad7645, 0xcf9a62][i % 3]
			});
		}
		for (const side of [-1.68, 1.68]) {
			const x = middle(lane) + side;
			for (const z of [from - 0.1, from + long + 0.1])
				add(group, new CylinderGeometry(0.13, 0.16, 1.5, 7), wood, [x, 0.55, z]);
			for (let i = 0; i < 6; i++) {
				// The rope hangs from post to post, in short straight pieces.
				const high = (k: number) => 1.15 - Math.sin(k * Math.PI) * 0.45;
				const [a, b] = [i / 6, (i + 1) / 6];
				const rise = high(b) - high(a);
				const at = from + ((a + b) / 2) * long;
				const piece = box(0.07, 0.07, Math.hypot(long / 6, rise) + 0.03);
				const y = (high(a) + high(b)) / 2;
				add(group, piece, rope, [x, y, at]).rotation.x = -Math.atan2(rise, long / 6);
				add(group, box(0.05, y + 0.1, 0.05), rope, [x, (y - 0.1) / 2, at]);
			}
		}
	}
	group.add(many(box(3.4, 0.1, 0.34), planks));
	return group;
}

/** Lanterns beside the road, for the night. */
export function lanterns(width: number, rows: readonly number[]) {
	const [posts, lamps]: { at: Matrix4; color: number }[][] = [[], []];
	for (const z of rows)
		for (const x of [-0.7, width + 0.7]) {
			posts.push({ at: put(x, 0.9, z), color: 0x5c4636 });
			lamps.push({ at: put(x, 1.95, z), color: 0xffd98a });
		}
	return [
		many(new CylinderGeometry(0.07, 0.1, 1.8, 6), posts),
		many(new IcosahedronGeometry(0.24, 1), lamps, { emissive: 0xffb74a, emissiveIntensity: 1.3 })
	];
}
