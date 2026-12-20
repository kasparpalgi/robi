import {
	Color,
	CylinderGeometry,
	IcosahedronGeometry,
	InstancedMesh,
	Matrix4,
	MeshStandardMaterial,
	Quaternion,
	Vector3,
	type Object3D
} from 'three';
import type { World } from '#lib/sim/world.ts';
import { palette } from './palette.ts';

const SCALE = { S: 0.75, M: 1, L: 1.3 } as const;

/**
 * The world's trees: a trunk and a round low-poly crown each. Until the catalogue draws every
 * object from its parts (task 006), trees are the only objects there are.
 */
export function createObjects(world: World): Object3D[] {
	const trees = [...world.objects.values()].filter((o) => o.defId === 'tree');
	const trunks = new InstancedMesh(
		new CylinderGeometry(0.16, 0.22, 1.4, 7),
		new MeshStandardMaterial({ color: palette.trunk, roughness: 0.9 }),
		trees.length
	);
	const crowns = new InstancedMesh(
		new IcosahedronGeometry(1, 0),
		new MeshStandardMaterial({ roughness: 0.8, flatShading: true }),
		trees.length
	);
	const m = new Matrix4();
	const turn = new Quaternion();
	const color = new Color();
	trees.forEach((t, i) => {
		const s = SCALE[t.size];
		const [x, y, z] = [t.at[0] + 0.5, t.at[1], t.at[2] + 0.5];
		turn.setFromAxisAngle(new Vector3(0, 1, 0), (t.rot * Math.PI) / 2 + i);
		trunks.setMatrixAt(i, m.compose(new Vector3(x, y + 0.7 * s, z), turn, new Vector3(s, s, s)));
		const crown = new Vector3(s * 1.05, s * 0.95, s * 1.05);
		crowns.setMatrixAt(i, m.compose(new Vector3(x, y + 1.9 * s, z), turn, crown));
		crowns.setColorAt(i, color.setHex(palette.leaves[i % palette.leaves.length]));
	});
	for (const mesh of [trunks, crowns]) mesh.castShadow = mesh.receiveShadow = true;
	return [trunks, crowns];
}
