import {
	Color,
	DoubleSide,
	Group,
	IcosahedronGeometry,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	RingGeometry,
	Vector3
} from 'three';
import type { V } from './parts.ts';

// Everything that flies about in the speedboat race and in the adventure (render/quest/): spray, drops and fireworks.
// One mesh for all of them.

const MOST = 320;
const FOAM = [0xffffff, 0xe2f7ff, 0xbdeaff];

interface Drop {
	at: V;
	v: V;
	age: number;
	life: number;
	size: number;
	falls: number; // blocks a second, each second
}

export function createDrops() {
	const mesh = new InstancedMesh(
		new IcosahedronGeometry(1, 0),
		new MeshBasicMaterial({ fog: false }),
		MOST
	);
	mesh.frustumCulled = false;
	mesh.count = 0;
	mesh.setColorAt(0, new Color()); // makes room for the colours
	const drops: (Drop & { color: Color })[] = [];
	const [matrix, scale] = [new Matrix4(), new Vector3()];

	function throwOne(at: V, v: V, size: number, life: number, color: number, falls = 12) {
		if (drops.length < MOST)
			drops.push({ at: [...at], v, size, life, falls, age: 0, color: new Color(color) });
	}
	const any = (spread: number) => (Math.random() - 0.5) * 2 * spread;

	return {
		mesh,
		throwOne,
		/** Water thrown up at a place: `side` is the way it goes, `wide` how far it scatters. */
		spray(at: V, count: number, wide: number, high: number, [sx, sz] = [0, 0]) {
			for (let i = 0; i < count; i++)
				throwOne(
					at,
					[sx + any(wide), high * (0.5 + Math.random() * 0.6), sz + any(wide)],
					0.05 + Math.random() * 0.07,
					0.9,
					FOAM[i % 3]
				);
		},
		/** A ball of coloured lights. */
		firework(at: V, colors: readonly number[]) {
			const speed = 4 + Math.random() * 1.5;
			for (let i = 0; i < 70; i++) {
				const up = 1 - (2 * (i + 0.5)) / 70;
				const [out, turn] = [Math.sqrt(1 - up * up) * speed, i * 2.39996];
				const v: V = [Math.cos(turn) * out, up * speed, Math.sin(turn) * out];
				throwOne(at, v, 0.13, 1.1 + Math.random() * 0.5, colors[i % colors.length], 3);
			}
		},
		/** `floor`: a drop that falls lower is gone. */
		update(dt: number, floor: number) {
			for (let i = drops.length - 1; i >= 0; i--) {
				const d = drops[i];
				d.age += dt;
				d.v[1] -= d.falls * dt;
				for (const k of [0, 1, 2]) d.at[k] += d.v[k] * dt;
				if (d.age > d.life || d.at[1] < floor) drops.splice(i, 1);
			}
			drops.forEach((d, i) => {
				const size = d.size * Math.min(1, (d.life - d.age) * 2.5);
				matrix.makeScale(size, size, size).setPosition(...d.at);
				mesh.setMatrixAt(i, matrix);
				mesh.setColorAt(i, d.color);
			});
			mesh.count = drops.length;
			mesh.instanceMatrix.needsUpdate = true;
			if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
		},
		clear: () => void (drops.length = mesh.count = 0)
	};
}

/** Rings that run out over the water from where something bumped. */
export function createRings() {
	const group = new Group();
	const rings = Array.from({ length: 4 }, () => {
		const material = new MeshBasicMaterial({
			transparent: true,
			depthWrite: false,
			side: DoubleSide
		});
		const ring = new Mesh(new RingGeometry(0.78, 1, 32).rotateX(-Math.PI / 2), material);
		ring.visible = false;
		group.add(ring);
		return { ring, material, age: 0 };
	});
	let next = 0;
	return {
		group,
		splash(at: V) {
			for (const age of [0, -0.18]) {
				const one = rings[next++ % rings.length];
				one.age = age;
				one.ring.position.set(...at);
			}
		},
		update(dt: number) {
			for (const one of rings) {
				one.age += dt;
				one.ring.visible = one.age > 0 && one.age < 1 && next > 0;
				one.ring.scale.setScalar(0.5 + one.age * 2.6);
				one.material.opacity = 0.85 * (1 - one.age);
			}
		}
	};
}
