import {
	BoxGeometry,
	Color,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	type BufferGeometry,
	type Object3D
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
	AIR,
	DIRT,
	GRASS,
	ROCK,
	SAND,
	SIZE,
	WATER,
	blockAt,
	isSolid,
	type World
} from '#lib/sim/world.ts';
import { palette } from './palette.ts';

const SEA_LEVEL = 1.55; // the sea floor's top is at 1 and the beach's at 2
const shades: Record<number, readonly number[]> = {
	[GRASS]: palette.grass,
	[SAND]: palette.sand,
	[DIRT]: palette.dirt,
	[ROCK]: palette.rock
};

/** A small, fixed hash so neighbouring blocks get slightly different shades. */
const hash = (x: number, y: number, z: number) =>
	((x * 73856093) ^ (y * 83492791) ^ (z * 19349663)) >>> 0;

type Cell = { x: number; y: number; z: number; color: number };

function instanced(
	geometry: BufferGeometry,
	material: MeshStandardMaterial,
	cells: Cell[],
	dy = 0.5
) {
	const mesh = new InstancedMesh(geometry, material, cells.length);
	const matrix = new Matrix4();
	const color = new Color();
	cells.forEach((c, i) => {
		mesh.setMatrixAt(i, matrix.makeTranslation(c.x + 0.5, c.y + dy, c.z + 0.5));
		mesh.setColorAt(i, color.setHex(c.color));
	});
	mesh.receiveShadow = true;
	return mesh;
}

/**
 * Every block of the world's grid that shows (it has an open side), the lake's surface, and the sea.
 * Drawn once. Redrawing changed chunks comes with block building (task 005).
 */
export function createTerrain(world: World): Object3D[] {
	const open = (x: number, y: number, z: number) => !isSolid(blockAt(world, x, y, z));
	const shows = (x: number, y: number, z: number) =>
		open(x + 1, y, z) ||
		open(x - 1, y, z) ||
		open(x, y + 1, z) ||
		open(x, y, z + 1) ||
		open(x, y, z - 1) ||
		(y > 0 && open(x, y - 1, z));
	const solid: Cell[] = [];
	const water: Cell[] = [];
	for (let y = 0; y < SIZE[1]; y++)
		for (let z = 0; z < SIZE[2]; z++)
			for (let x = 0; x < SIZE[0]; x++) {
				const b = blockAt(world, x, y, z);
				if (b === AIR) continue;
				if (b === WATER) {
					if (blockAt(world, x, y + 1, z) === AIR) water.push({ x, y, z, color: palette.lake });
					continue;
				}
				if (!shows(x, y, z)) continue;
				const s = shades[b] ?? palette.other;
				solid.push({ x, y, z, color: s[hash(x, y, z) % s.length] });
			}

	const blocks = instanced(
		new RoundedBoxGeometry(1, 1, 1, 2, 0.08),
		new MeshStandardMaterial({ roughness: 0.9 }),
		solid
	);
	blocks.castShadow = true;
	const lake = instanced(
		new BoxGeometry(1, 0.85, 1),
		new MeshStandardMaterial({ roughness: 0.3, transparent: true, opacity: 0.85 }),
		water,
		0.425
	);

	const sea = new Mesh(
		new PlaneGeometry(1200, 1200),
		new MeshStandardMaterial({ color: palette.water, roughness: 0.35 })
	);
	sea.rotation.x = -Math.PI / 2;
	sea.position.set(SIZE[0] / 2, SEA_LEVEL, SIZE[2] / 2);
	sea.receiveShadow = true;
	return [blocks, lake, sea];
}
