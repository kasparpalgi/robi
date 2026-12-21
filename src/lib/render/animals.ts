import {
	BoxGeometry,
	ConeGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	SphereGeometry,
	type BufferGeometry
} from 'three';
import { isNight, type Animal, type World } from '#lib/sim/world.ts';

// The chickens and the frog, built from primitives. They hop as they step, and chickens peck.

const mat = (color: number) =>
	new MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });

function model(kind: Animal['kind']): Group {
	const body = new Group();
	const add = (g: BufferGeometry, m: MeshStandardMaterial, x: number, y: number, z: number) => {
		const mesh = new Mesh(g, m);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		body.add(mesh);
		return mesh;
	};
	const dark = mat(0x3b3b4f);
	if (kind === 'hen') {
		const white = mat(0xfaf4e8);
		add(new SphereGeometry(0.24, 10, 8), white, 0, 0.3, 0).scale.set(0.9, 0.85, 1.15);
		add(new SphereGeometry(0.14, 10, 8), white, 0, 0.56, 0.2);
		add(new ConeGeometry(0.05, 0.12, 6), mat(0xff9a3c), 0, 0.55, 0.36).rotation.x = Math.PI / 2;
		add(new BoxGeometry(0.05, 0.1, 0.14), mat(0xff6b6b), 0, 0.71, 0.18);
		for (const x of [-0.09, 0.09]) {
			add(new SphereGeometry(0.025, 6, 6), dark, x, 0.6, 0.31);
			add(new BoxGeometry(0.04, 0.14, 0.04), mat(0xff9a3c), x, 0.07, 0);
		}
	} else {
		const green = mat(0x6fc05f);
		add(new SphereGeometry(0.26, 10, 8), green, 0, 0.18, 0).scale.set(1, 0.7, 1.1);
		for (const x of [-0.13, 0.13]) {
			add(new SphereGeometry(0.08, 8, 6), green, x, 0.36, 0.12);
			add(new SphereGeometry(0.04, 6, 6), dark, x, 0.38, 0.18);
			add(new SphereGeometry(0.12, 8, 6), green, x * 1.8, 0.1, -0.12);
		}
	}
	return body;
}

export function createAnimals(world: World) {
	const group = new Group();
	const looks = new Map<string, { root: Group; body: Group; yaw: number }>();

	return {
		group,
		update(dt: number) {
			const t = performance.now() / 1000;
			const alive = new Set(world.animals.map((a) => a.id));
			for (const [id, look] of looks)
				if (!alive.has(id)) {
					look.root.removeFromParent();
					looks.delete(id);
				}
			world.animals.forEach((a, i) => {
				let look = looks.get(a.id);
				if (!look) {
					const body = model(a.kind);
					look = { root: new Group().add(body), body, yaw: i };
					look.root.position.set(...a.pos);
					looks.set(a.id, look);
					group.add(look.root);
				}
				const { root, body } = look;
				if (a.to) look.yaw = Math.atan2(a.to[0] + 0.5 - a.pos[0], a.to[2] + 0.5 - a.pos[2]);
				const turn = look.yaw - root.rotation.y;
				root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 10));
				const k = 1 - Math.exp(-dt * 20);
				a.pos.forEach((v, axis) => {
					const now = root.position.getComponent(axis);
					root.position.setComponent(axis, now + (v - now) * k);
				});
				const hop = a.kind === 'frog' ? 0.35 : 0.06;
				body.position.y = a.to ? Math.abs(Math.sin(t * (a.kind === 'frog' ? 9 : 14))) * hop : 0;
				// A resting chicken pecks now and then. At night they sit still.
				const pecks =
					a.kind === 'hen' && !a.to && !isNight(world) && Math.sin(t * 0.9 + i * 2) > 0.3;
				body.rotation.x = pecks ? 0.35 + Math.sin(t * 9) * 0.25 : 0;
			});
		}
	};
}
