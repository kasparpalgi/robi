import {
	BoxGeometry,
	Color,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	type BufferGeometry,
	type Material
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
	AIR,
	BARK,
	COLORS,
	DIRT,
	GRASS,
	ICE,
	ROCK,
	SAND,
	SIZE,
	SNOW,
	WATER,
	blockAt,
	isSolid,
	type GameEvent,
	type World
} from '#lib/sim/world.ts';
import { palette } from './palette.ts';

const CHUNK = 16;
const PER_SIDE = SIZE[0] / CHUNK;
const SEA_LEVEL = 1.55; // the sea floor's top is at 1 and the beach's at 2
const shades: Record<number, readonly number[]> = {
	[GRASS]: palette.grass,
	[SAND]: palette.sand,
	[DIRT]: palette.dirt,
	[ROCK]: palette.rock,
	[SNOW]: palette.snow,
	[ICE]: palette.ice,
	[BARK]: palette.bark
};

/** A small, fixed hash so neighbouring blocks get slightly different shades. */
const hash = (x: number, y: number, z: number) =>
	((x * 73856093) ^ (y * 83492791) ^ (z * 19349663)) >>> 0;

// One mesh per chunk and look: the island's own blocks, wood, stone, glass, candy, and the lake.
const rounded = (r: number) => new RoundedBoxGeometry(1, 1, 1, 2, r);
const looks: { geometry: BufferGeometry; material: Material; dy: number; shadow: boolean }[] = [
	{
		geometry: rounded(0.08),
		material: new MeshStandardMaterial({ roughness: 0.9 }),
		dy: 0.5,
		shadow: true
	},
	{
		geometry: rounded(0.08),
		material: new MeshStandardMaterial({ roughness: 0.7 }),
		dy: 0.5,
		shadow: true
	}, // wood
	{
		geometry: rounded(0.02),
		material: new MeshStandardMaterial({ roughness: 1 }),
		dy: 0.5,
		shadow: true
	}, // stone
	{
		geometry: rounded(0.08),
		material: new MeshPhysicalMaterial({ roughness: 0.05, transparent: true, opacity: 0.45 }),
		dy: 0.5,
		shadow: false
	}, // glass
	{
		geometry: rounded(0.25),
		material: new MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1 }),
		dy: 0.5,
		shadow: true
	}, // candy
	{
		geometry: new BoxGeometry(1, 0.85, 1),
		material: new MeshStandardMaterial({ roughness: 0.3, transparent: true, opacity: 0.85 }),
		dy: 0.425,
		shadow: false
	} // the lake's surface
];
const LAKE = looks.length - 1;

/** Is the block in this cell drawn? */
export type Drawn = (x: number, y: number, z: number) => boolean;
type Cell = { x: number; y: number; z: number; color: number };

/** The island's blocks in chunks of 16 × 16 columns, each redrawn on its own when a block changes. */
export function createChunks(world: World) {
	const group = new Group();
	const chunks = new Map<number, Group>();
	const dirty = new Set<number>();
	let drawn: Drawn | null = null;
	const open = (x: number, y: number, z: number) =>
		!isSolid(blockAt(world, x, y, z)) || Boolean(drawn && !drawn(x, y, z));
	const shows = (x: number, y: number, z: number) =>
		open(x + 1, y, z) ||
		open(x - 1, y, z) ||
		open(x, y + 1, z) ||
		open(x, y, z + 1) ||
		open(x, y, z - 1) ||
		(y > 0 && open(x, y - 1, z));

	function build(cx: number, cz: number): Group {
		const cells: Cell[][] = looks.map(() => []);
		for (let y = 0; y < SIZE[1]; y++)
			for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++)
				for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
					const b = blockAt(world, x, y, z);
					if (b === AIR || (drawn && !drawn(x, y, z))) continue;
					if (b === WATER) {
						if (blockAt(world, x, y + 1, z) === AIR)
							cells[LAKE].push({ x, y, z, color: palette.lake });
						continue;
					}
					if (!shows(x, y, z)) continue;
					if (b < GRASS) {
						const kind = 1 + Math.floor((b - 1) / COLORS);
						cells[kind].push({ x, y, z, color: palette.blocks[(b - 1) % COLORS] });
					} else {
						const s = shades[b] ?? palette.other;
						cells[0].push({ x, y, z, color: s[hash(x, y, z) % s.length] });
					}
				}
		const out = new Group();
		const matrix = new Matrix4();
		const color = new Color();
		looks.forEach((look, k) => {
			if (!cells[k].length) return;
			const mesh = new InstancedMesh(look.geometry, look.material, cells[k].length);
			cells[k].forEach((c, i) => {
				mesh.setMatrixAt(i, matrix.makeTranslation(c.x + 0.5, c.y + look.dy, c.z + 0.5));
				mesh.setColorAt(i, color.setHex(c.color));
			});
			mesh.receiveShadow = true;
			mesh.castShadow = look.shadow;
			out.add(mesh);
		});
		return out;
	}

	function rebuild(id: number) {
		const old = chunks.get(id);
		if (old) {
			group.remove(old);
			old.children.forEach((m) => (m as InstancedMesh).dispose()); // frees the instance buffers only
		}
		const fresh = build(id % PER_SIDE, Math.floor(id / PER_SIDE));
		chunks.set(id, fresh);
		group.add(fresh);
	}

	const chunkOf = (x: number, z: number) =>
		Math.floor(z / CHUNK) * PER_SIDE + Math.floor(x / CHUNK);
	for (let id = 0; id < PER_SIDE * PER_SIDE; id++) rebuild(id);

	return {
		group,
		/** Marks the chunks of changed blocks (and the neighbours whose faces they uncover) for redrawing. */
		changed(events: GameEvent[]) {
			for (const e of events) {
				if (e.t !== 'blockChanged') continue;
				const [x, , z] = e.at;
				for (const [dx, dz] of [
					[0, 0],
					[1, 0],
					[-1, 0],
					[0, 1],
					[0, -1]
				]) {
					if (x + dx >= 0 && x + dx < SIZE[0] && z + dz >= 0 && z + dz < SIZE[2])
						dirty.add(chunkOf(x + dx, z + dz));
				}
			}
		},
		/** Draws only some of the blocks from now on (null: all of them again). */
		only(some: Drawn | null) {
			drawn = some;
			for (const id of chunks.keys()) dirty.add(id);
		},
		/** Redraws the marked chunks. Once a frame. */
		flush() {
			for (const id of dirty) rebuild(id);
			dirty.clear();
		}
	};
}

export function createSea(): Mesh {
	const sea = new Mesh(
		new PlaneGeometry(1200, 1200),
		new MeshStandardMaterial({ color: palette.water, roughness: 0.35 })
	);
	sea.rotation.x = -Math.PI / 2;
	sea.position.set(SIZE[0] / 2, SEA_LEVEL, SIZE[2] / 2);
	sea.receiveShadow = true;
	return sea;
}
