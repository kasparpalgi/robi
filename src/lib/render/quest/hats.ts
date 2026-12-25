import {
	BoxGeometry,
	CapsuleGeometry,
	ConeGeometry,
	CylinderGeometry,
	Group,
	TorusGeometry
} from 'three';
import { HATS } from '#lib/sim/quest/hats.ts';
import { add, ball, box, mat } from '../sea/parts.ts';

// The hats (sim/quest/hats.ts), as they sit on an avatar's head: the origin is the middle of the head's top.

type Hat = (typeof HATS)[number]['id'];
const gold = () => mat(0xffd23f, { roughness: 0.35, metalness: 0.2 });

const MAKE: Record<Hat, (hat: Group) => void> = {
	none() {},
	party(hat) {
		add(hat, new ConeGeometry(0.2, 0.46, 14), mat(0xff6b9d), [0, 0.2, 0]);
		for (const [i, y] of [0.06, 0.18, 0.3].entries())
			add(hat, new TorusGeometry(0.185 - i * 0.052, 0.022, 6, 16), mat(0x5ad1ff), [
				0,
				y,
				0
			]).rotation.x = Math.PI / 2;
		add(hat, ball(0.075), gold(), [0, 0.45, 0]);
	},
	propeller(hat) {
		const colors = [0xff5a5a, 0xffd23f, 0x4f9dff, 0x5fd068];
		colors.forEach((c, i) => {
			const quarter = new CylinderGeometry(
				0.16,
				0.29,
				0.17,
				6,
				1,
				false,
				(i * Math.PI) / 2,
				Math.PI / 2
			);
			add(hat, quarter, mat(c), [0, 0.06, 0]);
		});
		add(hat, box(0.36, 0.03, 0.22), mat(0xff5a5a), [0, -0.01, 0.3]);
		add(hat, new CylinderGeometry(0.018, 0.018, 0.14, 6), gold(), [0, 0.2, 0]);
		const blades = new Group();
		blades.name = 'spins';
		blades.position.y = 0.28;
		for (const x of [-1, 1])
			add(blades, box(0.26, 0.025, 0.09), mat(0xff9a3c), [x * 0.15, 0, 0]).rotation.x = x * 0.35;
		hat.add(blades);
	},
	pirate(hat) {
		const black = mat(0x2f2b3a);
		add(hat, new CylinderGeometry(0.22, 0.27, 0.24, 12), black, [0, 0.08, 0]);
		const front = add(
			hat,
			new CapsuleGeometry(0.13, 0.5, 4, 10),
			black,
			[0, 0.1, 0.2],
			[1, 1, 0.45]
		);
		front.rotation.z = Math.PI / 2;
		const back = add(
			hat,
			new CapsuleGeometry(0.13, 0.42, 4, 10),
			black,
			[0, 0.1, -0.18],
			[1, 1, 0.45]
		);
		back.rotation.z = Math.PI / 2;
		add(hat, ball(0.07), mat(0xffffff), [0, 0.13, 0.26], [1, 1, 0.5]);
		for (const turn of [-0.6, 0.6])
			add(hat, new BoxGeometry(0.22, 0.03, 0.03), mat(0xffffff), [0, 0.06, 0.265]).rotation.z =
				turn;
	},
	chef(hat) {
		const white = mat(0xffffff);
		add(hat, new CylinderGeometry(0.22, 0.2, 0.22, 14), white, [0, 0.08, 0]);
		for (let i = 0; i < 6; i++) {
			const a = (i / 6) * Math.PI * 2;
			add(hat, ball(0.14), white, [Math.sin(a) * 0.15, 0.27, Math.cos(a) * 0.15]);
		}
		add(hat, ball(0.18), white, [0, 0.33, 0]);
	},
	wizard(hat) {
		const blue = mat(0x5b4bd6);
		add(hat, new CylinderGeometry(0.42, 0.42, 0.035, 18), blue, [0, 0, 0]);
		add(hat, new ConeGeometry(0.24, 0.42, 14), blue, [0, 0.2, 0]);
		add(hat, new ConeGeometry(0.11, 0.3, 10), blue, [0.05, 0.47, 0]).rotation.z = -0.5;
		add(hat, new TorusGeometry(0.225, 0.03, 6, 18), gold(), [0, 0.05, 0]).rotation.x = Math.PI / 2;
		for (const [x, y, z] of [
			[0, 0.2, 0.17],
			[-0.12, 0.13, 0.17],
			[0.11, 0.3, 0.1]
		])
			// prettier-ignore
			add(hat, ball(0.035), gold(), [x, y, z]);
	},
	king(hat) {
		add(hat, new CylinderGeometry(0.24, 0.21, 0.16, 14), gold(), [0, 0.05, 0]);
		for (let i = 0; i < 6; i++) {
			const a = (i / 6) * Math.PI * 2;
			const [x, z] = [Math.sin(a) * 0.2, Math.cos(a) * 0.2];
			add(hat, new ConeGeometry(0.06, 0.2, 5), gold(), [x, 0.2, z]);
			add(hat, ball(0.035), mat([0xff5a7a, 0x5ad1ff, 0x9be15d][i % 3]), [x, 0.31, z]);
		}
	}
};

export function hatBody(hat: number): Group {
	const group = new Group();
	MAKE[HATS[hat]?.id ?? 'none'](group);
	return group;
}
