import { InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';

// The dark marks that the wheels leave on the road. The oldest ones go first.

const MOST = 500;
const EVERY = 0.3; // blocks

export function createWheelMarks() {
	const mesh = new InstancedMesh(
		new PlaneGeometry(0.2, 0.34).rotateX(-Math.PI / 2),
		new MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }),
		MOST
	);
	mesh.frustumCulled = false;
	mesh.count = 0;
	const matrix = new Matrix4();
	const last: [number, number][] = [];
	let next = 0;
	return {
		mesh,
		/** A car on the ground is at (x, z) now. */
		roll(lane: number, x: number, y: number, z: number, yaw: number) {
			const from = (last[lane] ??= [x, z]);
			if (Math.hypot(x - from[0], z - from[1]) < EVERY) return;
			last[lane] = [x, z];
			for (const side of [-0.5, 0.5]) {
				matrix
					.makeRotationY(yaw)
					.setPosition(x + Math.cos(yaw) * side, y, z - Math.sin(yaw) * side);
				mesh.setMatrixAt(next++ % MOST, matrix);
			}
			mesh.count = Math.min(next, MOST);
			mesh.instanceMatrix.needsUpdate = true;
		},
		/** On another road they have another colour. */
		paint: (color: number) => void mesh.material.color.setHex(color),
		clear: () => void (next = mesh.count = last.length = 0)
	};
}
