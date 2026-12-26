import { IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import { SIZE } from '#lib/sim/world.ts';

// Puffy clouds that drift over the island and the races. The sun lights them, so they go blue at night.

const CLOUDS = 14;
const PUFFS = 5; // in each
const WIDE = 420; // blocks from where they come to where they go
const matrix = new Matrix4();
const scale = new Vector3();

/** Always the same number for the same `i`, 0..1. */
const some = (i: number) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;

export function createClouds() {
	const mesh = new InstancedMesh(
		new IcosahedronGeometry(1, 2),
		new MeshStandardMaterial({
			color: 0xffffff,
			roughness: 1,
			emissive: 0xc8d6ea,
			emissiveIntensity: 0.42,
			fog: false
		}),
		CLOUDS * PUFFS
	);
	mesh.frustumCulled = false;
	return {
		mesh,
		/** `t`: seconds. */
		update(t: number) {
			for (let c = 0; c < CLOUDS; c++) {
				const x = ((some(c) * WIDE + t * (0.8 + some(c + 40))) % WIDE) - WIDE / 2;
				const far = 130 + some(c + 20) * 120;
				const z = c % 4 ? -far : far; // most of them are where one looks first
				const y = 26 + some(c + 60) * 34;
				const edge = Math.min(1, (WIDE / 2 - Math.abs(x)) / 30); // they grow and shrink at the ends
				for (let p = 0; p < PUFFS; p++) {
					const size = (5 + some(c * 9 + p) * 5) * (1 - Math.abs(p - 2) * 0.2) * edge;
					matrix.makeScale(...scale.set(size * 1.3, size * 0.62, size).toArray());
					matrix.setPosition(
						SIZE[0] / 2 + x + (p - 2) * 7.5,
						y + some(p + c) * 2.5,
						SIZE[2] / 2 + z
					);
					mesh.setMatrixAt(c * PUFFS + p, matrix);
				}
			}
			mesh.instanceMatrix.needsUpdate = true;
		}
	};
}
