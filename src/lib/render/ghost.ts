import { BoxGeometry, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import type { Vec3 } from '#lib/shared/save.ts';

/** A see-through block where the next one goes (or, when erasing, over the one that goes). */
export function createGhost() {
	const material = new MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false });
	const mesh = new Mesh(new BoxGeometry(1.03, 1.03, 1.03), material);
	mesh.visible = false;
	return {
		mesh,
		show(cell: Vec3 | null, color = 0xffffff) {
			mesh.visible = cell !== null;
			if (!cell) return;
			mesh.position.set(cell[0] + 0.5, cell[1] + 0.5, cell[2] + 0.5);
			material.color.setHex(color);
		}
	};
}

const PUFF_TIME = 0.4;

/** Little white puffs that swell and fade where a block was placed or removed. */
export function createPuffs() {
	const mesh = new Mesh(new SphereGeometry(0.5, 12, 8));
	const live: { mesh: Mesh; age: number }[] = [];
	return {
		spawn(cell: Vec3, parent: { add(m: Mesh): void }) {
			const puff = mesh.clone();
			puff.material = new MeshBasicMaterial({
				color: 0xffffff,
				transparent: true,
				depthWrite: false
			});
			puff.position.set(cell[0] + 0.5, cell[1] + 0.5, cell[2] + 0.5);
			parent.add(puff);
			live.push({ mesh: puff, age: 0 });
		},
		update(dt: number) {
			for (let i = live.length - 1; i >= 0; i--) {
				const p = live[i];
				p.age += dt;
				const t = Math.min(p.age / PUFF_TIME, 1);
				p.mesh.scale.setScalar(1 + t * 0.9);
				(p.mesh.material as MeshBasicMaterial).opacity = 0.7 * (1 - t);
				if (t >= 1) {
					p.mesh.removeFromParent();
					(p.mesh.material as MeshBasicMaterial).dispose();
					live.splice(i, 1);
				}
			}
		}
	};
}
