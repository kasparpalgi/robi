import { Group, InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import { onField } from '#lib/sim/aside.ts';
import { objectBox } from '#lib/sim/collide.ts';
import { widthOf } from '#lib/sim/course.ts';
import { FIELD } from '#lib/sim/match/field.ts';
import { AIR, GRASS, SIZE, blockAt, type GameEvent, type World } from '#lib/sim/world.ts';
import { plantOf, plants, some } from './plants.ts';

// Tufts of grass, small flowers and pebbles on the meadow, which sway in the wind. They are only drawn: nothing grows where something
// has been built or stands, or where a course or a field is laid. Reads the world; never changes it.

const [SX, SY, SZ] = SIZE;
export function createMeadow(world: World) {
	const group = new Group();
	const time = { value: 0 };
	const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1 });
	material.onBeforeCompile = (shader) => {
		shader.uniforms.time = time;
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nuniform float time;')
			.replace(
				'#include <begin_vertex>',
				`#include <begin_vertex>
				vec2 root = instanceMatrix[3].xz;
				float wind = sin(time * 1.7 + root.x * 0.5 + root.y * 0.35) + 0.4 * sin(time * 4.1 + root.x * 2.0);
				transformed.xz += vec2(wind, wind * 0.6) * position.y * position.y * 0.9;`
			);
	};

	const places: { x: number; z: number; kind: number; slot: number }[] = []; // by column
	const shapes = plants();
	const counts = shapes.map(() => 0);
	for (let i = 0; i < SX * SZ; i++) {
		const [x, z] = [i % SX, Math.floor(i / SX)];
		const kind = plantOf(x, z) ?? -1;
		places.push({ x, z, kind, slot: kind < 0 ? 0 : counts[kind]++ });
	}
	const meshes = shapes.map((plant, kind) => {
		const mesh = new InstancedMesh(plant, material, counts[kind]);
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		group.add(mesh);
		return mesh;
	});

	const under = new Map<string, number[]>(); // the columns that each object stands in
	const stands = new Uint8Array(SX * SZ); // how many stand in each column
	const dirty = new Set<number>();
	const all = () => places.forEach((_, i) => dirty.add(i));
	/** An object stands somewhere now, or nowhere any more. */
	function place(id: string) {
		for (const i of under.get(id) ?? []) (stands[i]--, dirty.add(i));
		under.delete(id);
		const obj = world.objects.get(id);
		if (!obj) return;
		const { min, max } = objectBox(obj);
		const columns: number[] = [];
		for (let z = Math.max(0, Math.floor(min[2])); z < Math.min(SZ, max[2]); z++)
			for (let x = Math.max(0, Math.floor(min[0])); x < Math.min(SX, max[0]); x++)
				columns.push(x + SX * z);
		for (const i of columns) (stands[i]++, dirty.add(i));
		under.set(id, columns);
	}

	/** The course of a race, or the field of football and tag: nothing may be in the way of the eye there. */
	function played() {
		const { race } = world;
		if (race) return { at: race.at, width: widthOf(race.game), depth: race.game.depth };
		const field = onField(world);
		return field && { at: field.at, ...FIELD };
	}
	let mown: ReturnType<typeof played> = null;

	const [matrix, scale] = [new Matrix4(), new Vector3()];
	function grow(i: number) {
		const { x, z, kind, slot } = places[i];
		if (kind < 0) return;
		let y = SY - 1;
		while (y > 0 && blockAt(world, x, y, z) === AIR) y--;
		const short =
			mown &&
			x >= mown.at[0] &&
			x < mown.at[0] + mown.width &&
			z >= mown.at[2] &&
			z < mown.at[2] + mown.depth;
		const size =
			blockAt(world, x, y, z) === GRASS && !stands[i] && !short ? 0.85 + 0.5 * some(i + 7) : 0;
		matrix.makeRotationY(some(i + 3) * 6.28).scale(scale.setScalar(size));
		matrix.setPosition(x + 0.5, y + 1, z + 0.5);
		meshes[kind].setMatrixAt(slot, matrix);
		meshes[kind].instanceMatrix.needsUpdate = true;
	}

	for (const id of world.objects.keys()) place(id);
	all();
	return {
		group,
		changed(events: GameEvent[]) {
			for (const e of events) {
				if (e.t === 'blockChanged') dirty.add(e.at[0] + SX * e.at[2]);
				if (e.t === 'objectPlaced' || e.t === 'objectChanged' || e.t === 'objectRemoved')
					place(e.id);
			}
		},
		/** Once a frame. `t`: seconds. */
		update(t: number) {
			time.value = t % 3000;
			const now = played();
			if (now?.at !== mown?.at) all();
			mown = now;
			for (const i of dirty) grow(i);
			dirty.clear();
		}
	};
}
