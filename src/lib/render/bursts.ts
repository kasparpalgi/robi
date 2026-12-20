import { Mesh, MeshBasicMaterial, SphereGeometry, type Object3D } from 'three';

// A handful of little balls that fly out of an object when it is tapped and fall back: an apple, a
// bird, a splash, confetti.

const GRAVITY = 12;
const LIFE = 1.1;
const ball = new SphereGeometry(0.1, 8, 6);

export function createBursts(parent: Object3D) {
	const live: { mesh: Mesh; v: [number, number, number]; age: number }[] = [];
	return {
		spawn(colors: readonly number[], at: readonly [number, number, number], count = 12) {
			for (let i = 0; i < count; i++) {
				const mesh = new Mesh(
					ball,
					new MeshBasicMaterial({ color: colors[i % colors.length], transparent: true })
				);
				mesh.position.set(...at);
				const a = (i / count) * Math.PI * 2 + i;
				const speed = 1.5 + (i % 3) * 0.8;
				parent.add(mesh);
				live.push({ mesh, v: [Math.cos(a) * speed, 4 + (i % 4), Math.sin(a) * speed], age: 0 });
			}
		},
		update(dt: number) {
			for (let i = live.length - 1; i >= 0; i--) {
				const b = live[i];
				b.age += dt;
				b.v[1] -= GRAVITY * dt;
				b.mesh.position.x += b.v[0] * dt;
				b.mesh.position.y += b.v[1] * dt;
				b.mesh.position.z += b.v[2] * dt;
				(b.mesh.material as MeshBasicMaterial).opacity = Math.min(1, (LIFE - b.age) * 3);
				if (b.age >= LIFE) {
					b.mesh.removeFromParent();
					(b.mesh.material as MeshBasicMaterial).dispose();
					live.splice(i, 1);
				}
			}
		}
	};
}
