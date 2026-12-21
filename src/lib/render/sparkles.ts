import { InstancedMesh, Matrix4, MeshBasicMaterial, OctahedronGeometry, Vector3 } from 'three';
import { LEADING } from '#lib/sim/robots/lead.ts';
import { chestOf } from '#lib/sim/treasure.ts';
import type { World } from '#lib/sim/world.ts';

// Little golden sparkles on the way ahead while Piilu leads the child to a treasure, and round the chest.

const TRAIL = 14; // cells ahead of Piilu
const ROUND = 8; // round the chest
const FAR = 1000; // out of sight

export function createSparkles(world: World) {
	const mesh = new InstancedMesh(
		new OctahedronGeometry(0.2),
		new MeshBasicMaterial({ color: 0xffe066 }),
		TRAIL + ROUND
	);
	mesh.frustumCulled = false;
	mesh.visible = false;
	const matrix = new Matrix4();
	const scale = new Vector3();
	const put = (i: number, x: number, y: number, z: number, t: number) => {
		const size = 0.6 + 0.5 * Math.sin(t * 6 + i * 1.7);
		matrix.makeRotationY(t * 2 + i).scale(scale.setScalar(size));
		mesh.setMatrixAt(i, matrix.setPosition(x, y, z));
	};

	return {
		mesh,
		update() {
			const piilu = world.robots.find((r) => r.id === 'piilu');
			const job = piilu?.queue[0];
			const what = job && job.step >= LEADING ? job.args.treasure : undefined;
			const chest = typeof what === 'string' ? chestOf(world, what) : undefined;
			mesh.visible = Boolean(chest);
			if (!chest || !piilu) return;
			const t = performance.now() / 1000;
			for (let i = 0; i < TRAIL; i++) {
				const [x, y, z] = piilu.path[i] ?? [0, FAR, 0];
				put(i, x + 0.5, y + 0.6 + Math.sin(t * 3 + i) * 0.2, z + 0.5, t);
			}
			for (let i = 0; i < ROUND; i++) {
				const a = (i / ROUND) * Math.PI * 2 + t;
				const [x, y, z] = chest.at;
				put(
					TRAIL + i,
					x + 0.5 + Math.cos(a) * 0.8,
					y + 0.6 + (i % 3) * 0.35,
					z + 0.5 + Math.sin(a) * 0.8,
					t
				);
			}
			mesh.instanceMatrix.needsUpdate = true;
		}
	};
}
