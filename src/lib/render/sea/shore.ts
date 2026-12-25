import { CircleGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';
import { SURFACE, type V } from './parts.ts';

// Where the sea meets land: shallow water round the islands, and foam that comes and goes, also round rocks and
// buoys. A circle under each block at the edge of the land, a wider one for the shallows.

const LAYERS = [
	{ color: 0x6fdce6, radius: 2.1, y: 0.005 },
	{ color: 0xa6f0ee, radius: 1.35, y: 0.012 },
	{ color: 0xffffff, radius: 0.92, y: 0.02 }
];

export function createShore(most = 260) {
	const group = new Group();
	const layers = LAYERS.map((layer) => {
		const mesh = new InstancedMesh(
			new CircleGeometry(1, 14).rotateX(-Math.PI / 2),
			new MeshStandardMaterial({ color: layer.color, roughness: 0.5 }),
			most
		);
		mesh.frustumCulled = false;
		mesh.receiveShadow = true;
		group.add(mesh);
		return { ...layer, mesh };
	});
	const matrix = new Matrix4();
	let edge: V[] = [];
	let stones: V[] = [];
	return {
		group,
		/** The cells at the surface, from the corner of the course: `sand` of the islands, and what else sticks out. */
		lay(sand: V[], rocks: V[]) {
			const has = new Set(sand.map(([x, , z]) => `${x},${z}`));
			stones = rocks;
			edge = sand
				.filter(([x, , z]) =>
					[
						[1, 0],
						[-1, 0],
						[0, 1],
						[0, -1]
					].some(([dx, dz]) => !has.has(`${x + dx},${z + dz}`))
				)
				.slice(0, most - rocks.length);
		},
		update(t: number) {
			for (const [layer, { mesh, radius, y }] of layers.entries()) {
				const foam = layer === layers.length - 1;
				const cells = foam ? [...edge, ...stones] : edge;
				mesh.count = cells.length;
				cells.forEach(([x, , z], i) => {
					const r =
						(i < edge.length ? radius : 0.72) + 0.07 * Math.sin(t * 1.6 + x * 0.7 + z * 0.9);
					matrix.makeScale(r, 1, r).setPosition(x + 0.5, SURFACE + y, z + 0.5);
					mesh.setMatrixAt(i, matrix);
				});
				mesh.instanceMatrix.needsUpdate = true;
			}
		}
	};
}
