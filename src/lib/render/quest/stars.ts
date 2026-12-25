import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape } from 'three';
import type { Star } from '#lib/sim/quest/stars.ts';

// The stars of the adventure: they turn in the air, and jump up when somebody takes one.

const GONE = 0.5; // seconds

function starShape() {
	const shape = new Shape();
	for (let i = 0; i < 10; i++) {
		const [a, r] = [(i / 10) * Math.PI * 2, i % 2 ? 0.17 : 0.38];
		const [x, y] = [Math.sin(a) * r, Math.cos(a) * r];
		if (i) shape.lineTo(x, y);
		else shape.moveTo(x, y);
	}
	const bevel = { bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 };
	return new ExtrudeGeometry(shape.closePath(), { depth: 0.08, ...bevel }).translate(0, 0, -0.04);
}

export function createStars() {
	const group = new Group();
	const geometry = starShape();
	const gold = new MeshStandardMaterial({
		color: 0xffd23f,
		emissive: 0xffa800,
		emissiveIntensity: 0.55,
		roughness: 0.3
	});
	let shown: { star: Star; mesh: Mesh; gone: number }[] = [];
	return {
		group,
		update(dt: number, stars: Star[]) {
			if (
				shown.length !== stars.length ||
				shown.some((s, i) => s.star.at.join() !== stars[i].at.join())
			) {
				group.clear();
				shown = stars.map((star) => ({
					star,
					mesh: new Mesh(geometry, gold),
					gone: star.got ? GONE : 0
				}));
				group.add(...shown.map((s) => s.mesh));
			}
			const t = performance.now() / 1000;
			shown.forEach((s, i) => {
				s.star = stars[i]; // another object after the island has come from the other computer
				if (s.star.got) s.gone += dt;
				const [x, y, z] = s.star.at;
				const up = s.gone / GONE;
				s.mesh.visible = up < 1;
				s.mesh.position.set(x + 0.5, y + 0.75 + Math.sin(t * 2 + i) * 0.12 + up * 1.6, z + 0.5);
				s.mesh.rotation.y = t * (1.6 + up * 12) + i;
				s.mesh.scale.setScalar(1.15 * (1 - up * 0.7));
			});
		}
	};
}
