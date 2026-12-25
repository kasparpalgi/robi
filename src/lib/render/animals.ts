import {
	BoxGeometry,
	ConeGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	SphereGeometry,
	type BufferGeometry
} from 'three';

import type { Critter } from '#lib/sim/quest/critters.ts';
import { isNight, type Animal, type World } from '#lib/sim/world.ts';
import { friendBody } from './quest/friends.ts';
import { jamCoat } from './quest/jam.ts';

// The chickens, the frog and the friends of the adventure (quest/), built from primitives. They hop as they step, and
// chickens peck. In the adventure an animal is covered in jam until it has been washed.

const JUMPS = 1.2; // seconds: a friend who has been tapped, or washed clean
const HOPS: Partial<Record<Animal['kind'], number>> = { hen: 0.06, frog: 0.35 }; // blocks high, as it steps
const FAR = 6; // blocks: further than this it does not walk, it is there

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
	} else if (kind !== 'frog') return friendBody(kind);
	else {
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
	interface Look {
		root: Group;
		body: Group;
		yaw: number;
		jam?: ReturnType<typeof jamCoat>;
		jumps: number; // seconds that it still jumps for joy
	}
	const looks = new Map<string, Look>();
	const jump = (id: string) => {
		const look = looks.get(id);
		if (look) look.jumps = JUMPS;
	};

	return {
		group,
		jump,
		update(dt: number) {
			const t = performance.now() / 1000;
			const { quest } = world;
			const animals: (Animal | Critter)[] = [...world.animals, ...(quest?.animals ?? [])];
			const alive = new Set(animals.map((a) => a.id));
			for (const [id, look] of looks)
				if (!alive.has(id)) {
					look.root.removeFromParent();
					looks.delete(id);
				}
			animals.forEach((a, i) => {
				let look = looks.get(a.id);
				if (!look) {
					const body = model(a.kind);
					look = { root: new Group().add(body), body, yaw: i, jumps: 0 };
					look.root.position.set(...a.pos);
					looks.set(a.id, look);
					group.add(look.root);
				}
				const { root, body } = look;
				const sticky = 'jam' in a ? a.jam / a.most : 0;
				if (sticky && !look.jam) body.add((look.jam = jamCoat()).coat);
				look.jam?.cover(sticky);
				const next = a.to ?? ('path' in a ? a.path[0] : undefined);
				if (next) look.yaw = Math.atan2(next[0] + 0.5 - a.pos[0], next[2] + 0.5 - a.pos[2]);
				if (Math.hypot(root.position.x - a.pos[0], root.position.z - a.pos[2]) > FAR)
					root.position.set(...a.pos);
				const turn = look.yaw - root.rotation.y;
				root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 10));
				const k = 1 - Math.exp(-dt * 20);
				a.pos.forEach((v, axis) => {
					const now = root.position.getComponent(axis);
					root.position.setComponent(axis, now + (v - now) * k);
				});
				look.jumps = Math.max(0, look.jumps - dt);
				const joy = look.jumps > 0 || (quest?.step === 'party' && 'jam' in a);
				const hop = joy ? 0.55 : sticky ? 0.22 : (HOPS[a.kind] ?? 0.14);
				const pace = joy ? 7 : a.kind === 'frog' ? 9 : 14;
				body.position.y = next || joy ? Math.abs(Math.sin(t * pace + i)) * hop : 0;
				// A resting chicken pecks now and then. At night they sit still.
				const pecks =
					a.kind === 'hen' && !a.to && !isNight(world) && Math.sin(t * 0.9 + i * 2) > 0.3;
				body.rotation.x = pecks ? 0.35 + Math.sin(t * 9) * 0.25 : 0;
			});
		}
	};
}
