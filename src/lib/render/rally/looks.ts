import {
	CapsuleGeometry,
	ConeGeometry,
	CylinderGeometry,
	TorusGeometry,
	type BufferGeometry
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RoadKind } from '#lib/shared/garage.ts';

// What each road of the rally (sim/races/roads.ts) looks like: its colours, what grows beside it and its mountains.

export interface Look {
	ground: number[];
	road: [number, number, number]; // red, green, blue
	soft: { color: number; shine: number }; // the mud, the ice or the sand
	dust: number[];
	splash: number[]; // from the soft ground
	marks: number; // of the wheels
	/** What grows here: its parts, how high each is, and its colours. */
	plants: { shape: BufferGeometry; up: number; colors: number[] }[];
	many: number;
	stones: number[];
	peaks: { shape: BufferGeometry; colors: number[]; cap: number | null; tall?: number }; // `tall`: 1 is a high mountain
	evening: number; // how far the sky is towards the sunset (1), or on into the night (2), while they drive
}

/** A cactus with two arms. */
function cactus() {
	const arm = (side: number, up: number) => [
		new CylinderGeometry(0.13, 0.13, 0.5, 7).rotateZ(Math.PI / 2).translate(side * 0.4, up, 0),
		new CapsuleGeometry(0.14, 0.5, 3, 7).translate(side * 0.62, up + 0.3, 0)
	];
	return mergeGeometries([
		new CapsuleGeometry(0.24, 1.7, 4, 9).translate(0, 1.05, 0),
		...arm(-1, 0.9),
		...arm(1, 1.2)
	]);
}
export const cactusShape = cactus();

const cone = (r: number, h: number) => new ConeGeometry(r, h, 7);
const trunk = new CylinderGeometry(0.2, 0.28, 1.4, 6);
const AUTUMN = [0x3f8f5a, 0x4fa565, 0x2f7d52, 0xe8963c, 0xd9622f, 0xf0bf45];

export const LOOKS: Record<RoadKind, Look> = {
	forest: {
		ground: [0x86c96f, 0x92d178, 0x7abf66, 0x9ad67c],
		road: [214, 170, 122],
		soft: { color: 0x6b4a2f, shine: 0x8a6443 },
		dust: [0xd9b48a, 0xe6c9a3, 0xc99f74],
		splash: [0x6b4a2f, 0x7d5838, 0x553921],
		marks: 0x5a3d25,
		plants: [
			{ shape: trunk, up: 0.5, colors: [0x7a5236] },
			{ shape: cone(1.35, 2.3), up: 1.9, colors: AUTUMN },
			{ shape: cone(0.95, 1.9), up: 3.3, colors: AUTUMN }
		],
		many: 420,
		stones: [0xb9bcc4, 0xe86a6a, 0x9ed36a],
		peaks: { shape: cone(1, 1), colors: [0x7d8fb3, 0x8a9abd], cap: 0xffffff },
		evening: 0.55
	},
	snow: {
		ground: [0xf4f9ff, 0xe9f2fb, 0xfcfeff, 0xe2edf9],
		road: [206, 222, 240],
		soft: { color: 0x8fd4ee, shine: 0xe2f8ff },
		dust: [0xffffff, 0xeaf4ff, 0xd6e8fb],
		splash: [0xffffff, 0xbfeaff, 0xe2f8ff],
		marks: 0x7f9cc0,
		plants: [
			{ shape: trunk, up: 0.5, colors: [0x6e5040] },
			{ shape: cone(1.45, 2.3), up: 1.8, colors: [0x2f7360, 0x3a8069, 0x2a6757] },
			{ shape: cone(1.2, 1.5), up: 2.6, colors: [0xffffff, 0xf2f8ff] },
			{ shape: cone(0.95, 1.7), up: 3.4, colors: [0x347a66, 0x2f7360] },
			{ shape: cone(0.62, 1.05), up: 4.0, colors: [0xffffff] }
		],
		many: 340,
		stones: [0xffffff, 0xdbe9f8, 0xaebfd4],
		peaks: { shape: cone(1, 1), colors: [0x9db4d8, 0xabc0e0], cap: 0xffffff },
		evening: 0.25
	},
	desert: {
		ground: [0xffc49a, 0xffb98c, 0xffd0aa, 0xf7ae82],
		road: [255, 222, 196],
		soft: { color: 0xffe08a, shine: 0xfff0b8 },
		dust: [0xa08a80, 0xb59d90, 0x8d786f],
		splash: [0xf6dc9a, 0xe9c77c, 0xffedbb],
		marks: 0x6e4a3a,
		plants: [
			{ shape: cactusShape, up: 0, colors: [0x3f9d63, 0x4bab6c, 0x35885a] },
			{
				shape: new TorusGeometry(0.16, 0.09, 5, 9).rotateX(Math.PI / 2),
				up: 2.2,
				colors: [0xff7ab8, 0xffd23f, 0xff8a5c]
			} // in flower
		],
		many: 150,
		stones: [0xc9774a, 0xb5653f, 0xe0935c],
		peaks: {
			shape: new CylinderGeometry(0.26, 0.4, 1, 9),
			colors: [0xd97a5c, 0xe88b69],
			cap: null,
			tall: 0.3 // low: over them are the stars
		},
		evening: 2
	}
};
