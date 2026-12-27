import { Color, Group, InstancedMesh, Matrix4 } from 'three';
import {
	AIR,
	COLORS,
	GRASS,
	MATERIALS,
	SIZE,
	WATER,
	blockAt,
	isSolid,
	type GameEvent,
	type World
} from '#lib/sim/world.ts';
import { BEHIND, LAKE, grassAt, hash, lake, looks, shades } from './blockLooks.ts';
import { palette } from './palette.ts';

const CHUNK = 16;
const PER_SIDE = SIZE[0] / CHUNK;
const isGlass = (b: number) => b < GRASS && MATERIALS[Math.floor((b - 1) / COLORS)] === 'glass';
/** Is the block in this cell drawn? */
export type Drawn = (x: number, y: number, z: number) => boolean;
type Cell = { x: number; y: number; z: number; color: number; grass?: boolean };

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
		open(x, y - 1, z);
	/** At the foot of a wall one looks in between the rounded edges, and sees what is behind. */
	const peeps = (x: number, y: number, z: number) =>
		open(x + 1, y + 1, z) ||
		open(x - 1, y + 1, z) ||
		open(x, y + 1, z + 1) ||
		open(x, y + 1, z - 1);

	function build(cx: number, cz: number): Group {
		const cells: Cell[][] = looks.map(() => []);
		// The lowest layer is under the sea, which one cannot see through.
		for (let y = 1; y < SIZE[1]; y++)
			for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++)
				for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
					const b = blockAt(world, x, y, z);
					if (b === AIR || (drawn && !drawn(x, y, z))) continue;
					if (b === WATER) {
						if (blockAt(world, x, y + 1, z) === AIR)
							cells[LAKE].push({ x, y, z, color: palette.lake });
						continue;
					}
					const seen = shows(x, y, z);
					if (!seen && (isGlass(b) || !peeps(x, y, z))) continue;
					if (b < GRASS) {
						const kind = 1 + Math.floor((b - 1) / COLORS);
						cells[seen ? kind : BEHIND].push({ x, y, z, color: palette.blocks[(b - 1) % COLORS] });
					} else {
						const s = shades[b] ?? palette.other;
						cells[seen ? 0 : BEHIND].push({
							x,
							y,
							z,
							color: s[hash(x, y, z) % s.length],
							grass: b === GRASS
						});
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
				mesh.setColorAt(i, c.grass ? grassAt(color, c.x, c.y, c.z) : color.setHex(c.color));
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
		/** Redraws the marked chunks, and moves the light on the lake. Once a frame. `t`: seconds. */
		update(t: number) {
			lake.update(t);
			for (const id of dirty) rebuild(id);
			dirty.clear();
		}
	};
}
