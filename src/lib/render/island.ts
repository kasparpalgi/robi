import {
	Color,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	type Object3D
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { palette } from './palette.ts';

export const ISLAND_SIZE = 64;
const WATER_LEVEL = 0.55; // blocks fill y 0..1, so each one shows a little above the water

/** Land, sand or water for a column, in a rounded square with a gently wavy shore. */
function cellKind(x: number, z: number): 'grass' | 'sand' | null {
	const h = ISLAND_SIZE / 2;
	const dx = (x + 0.5 - h) / h;
	const dz = (z + 0.5 - h) / h;
	const shore = 0.97 + 0.025 * Math.sin(Math.atan2(dz, dx) * 6);
	const d = Math.hypot(dx * dx, dz * dz) ** 0.5; // superellipse, power 4
	if (d > shore) return null;
	return d > shore - 0.09 ? 'sand' : 'grass';
}

/** A small, fixed hash so neighbouring blocks get slightly different shades. */
const shade = (x: number, z: number, n: number) => (((x * 73856093) ^ (z * 19349663)) >>> 0) % n;

/** One layer of bevelled blocks (one InstancedMesh) and the sea around it. */
export function createIsland(): Object3D[] {
	const cells: { x: number; z: number; color: number }[] = [];
	for (let x = 0; x < ISLAND_SIZE; x++) {
		for (let z = 0; z < ISLAND_SIZE; z++) {
			const kind = cellKind(x, z);
			if (!kind) continue;
			const shades = palette[kind];
			cells.push({ x, z, color: shades[shade(x, z, shades.length)] });
		}
	}

	const geometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.08);
	const blocks = new InstancedMesh(
		geometry,
		new MeshStandardMaterial({ roughness: 0.9 }),
		cells.length
	);
	const matrix = new Matrix4();
	const color = new Color();
	cells.forEach((c, i) => {
		blocks.setMatrixAt(i, matrix.makeTranslation(c.x + 0.5, 0.5, c.z + 0.5));
		blocks.setColorAt(i, color.setHex(c.color));
	});
	blocks.castShadow = true;
	blocks.receiveShadow = true;

	const water = new Mesh(
		new PlaneGeometry(1200, 1200),
		new MeshStandardMaterial({ color: palette.water, roughness: 0.35 })
	);
	water.rotation.x = -Math.PI / 2;
	water.position.set(ISLAND_SIZE / 2, WATER_LEVEL, ISLAND_SIZE / 2);
	water.receiveShadow = true;

	return [blocks, water];
}
