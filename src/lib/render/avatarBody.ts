import {
	CapsuleGeometry,
	CatmullRomCurve3,
	ConeGeometry,
	CylinderGeometry,
	Group,
	MeshStandardMaterial,
	SphereGeometry,
	TorusGeometry,
	TubeGeometry,
	Vector3,
	type Material
} from 'three';
import { melt } from './melt.ts';
import { palette } from './palette.ts';
import { hatBody } from './quest/hats.ts';
import { add, ball, box, type V } from './sea/parts.ts';

// What an avatar looks like: a round, friendly figure in clothes, with a backpack and a tail, for the child sees it from behind.
// 6 looks (its ears and its tail) × 8 colours, chosen in ui/AvatarPicker.svelte. How it moves: avatar.ts.

const HEAD = 1.45; // where a hat sits
const [WHITE, DARK, GOLD] = [0xfff7ea, 0x3b3b4f, 0xffd966];
/** The shirt, the trousers, and the backpack and shoes that go with each colour of skin (palette.avatar). */
const CLOTHES = [
	[0x4fc4bd, 0x4a62a8, 0xffc93c],
	[0x5aa9e6, 0x3f4e8c, 0xff6b6b],
	[0xff7a8a, 0x4a62a8, 0x4fc08d],
	[0xffd23f, 0x8a5a3c, 0xff7f50],
	[0xff9a5c, 0x5b4b9a, 0xffd23f],
	[0xffe066, 0xd9536b, 0xff8a3c],
	[0x9be15d, 0x5b4b9a, 0xff9a3c],
	[0x5fd3c4, 0x6a5acd, 0xffdf6b]
];
const cloth = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const paint = (color: number) => new MeshStandardMaterial({ color });

/** What each look wears on its head: cat ears, bunny ears, bear ears, an antenna, a crown, a unicorn horn. */
function top(to: Group, look: number, skin: Material) {
	const gold = paint(GOLD);
	for (const s of [-1, 1]) {
		if (look === 0)
			add(to, new ConeGeometry(0.1, 0.22, 4), skin, [s * 0.16, 1.5, 0]).rotation.z = -s * 0.35;
		if (look === 1)
			add(to, new CapsuleGeometry(0.06, 0.3, 3, 6), skin, [s * 0.1, 1.62, 0]).rotation.z =
				-s * 0.15;
		if (look === 2) add(to, ball(0.1), skin, [s * 0.2, 1.42, 0]);
	}
	if (look === 3) {
		add(to, new CylinderGeometry(0.015, 0.015, 0.2, 5), gold, [0, 1.52, 0]);
		add(to, ball(0.05), gold, [0, 1.65, 0]);
	}
	if (look === 4) add(to, new CylinderGeometry(0.18, 0.14, 0.14, 5), gold, [0, 1.5, 0]);
	if (look === 5) add(to, new ConeGeometry(0.06, 0.26, 6), gold, [0, 1.58, 0]);
}

/** And its tail, which begins at 0 and goes back: a cat's, a bunny's, a bear's, a spring, a lion's and a rainbow. */
function tailOf(look: number, skin: Material) {
	const tail = new Group();
	const tube = (points: V[], thick: number, m: Material) =>
		add(
			tail,
			new TubeGeometry(
				new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
				points.length * 4,
				thick,
				6
			),
			m,
			[0, 0, 0]
		);
	if (look === 0) {
		tube([[0, 0, 0], [0, 0, -0.18], [0, 0.16, -0.34], [0, 0.42, -0.36], [0, 0.56, -0.28]], 0.05, skin); // prettier-ignore
		add(tail, ball(0.065), paint(WHITE), [0, 0.57, -0.27]);
	} else if (look === 1) add(tail, ball(0.13), paint(WHITE), [0, 0, -0.06]);
	else if (look === 2) add(tail, ball(0.1), skin, [0, 0, -0.04]);
	else if (look === 3) {
		const turn = (i: number): V => [
			Math.sin(i * 1.3) * 0.055,
			i * 0.012 + Math.cos(i * 1.3) * 0.055,
			-i * 0.019
		];
		tube(
			Array.from({ length: 20 }, (_, i) => turn(i)),
			0.016,
			paint(GOLD)
		);
		add(tail, ball(0.075), paint(GOLD), [0, 0.25, -0.4]);
	} else if (look === 4) {
		tube([[0, 0, 0], [0, -0.05, -0.2], [0, 0.08, -0.38], [0, 0.34, -0.42]], 0.032, skin); // prettier-ignore
		add(tail, ball(0.1), paint(0xb8743c), [0, 0.4, -0.42], [1, 1.35, 1]);
	} else
		for (const [i, color] of [0xff7ab8, 0xffd23f, 0x5ad1ff].entries()) {
			const x = (i - 1) * 0.07;
			tube([[x / 2, 0, 0], [x, 0.1, -0.16], [x * 1.4, 0, -0.32], [x * 1.8, -0.2, -0.38]], 0.05, paint(color)); // prettier-ignore
		}
	const mesh = new Group().add(melt(tail, cloth));
	mesh.position.set(0, 0.4, -0.25);
	return mesh;
}

function backpack(color: number) {
	const pack = new Group();
	const main = paint(color);
	const dark = paint(color);
	dark.color.multiplyScalar(0.72);
	add(pack, new CapsuleGeometry(0.17, 0.14, 3, 10), main, [0, 0.76, -0.31], [1.1, 1, 0.75]);
	add(pack, box(0.3, 0.07, 0.2), dark, [0, 0.93, -0.31]);
	add(pack, box(0.22, 0.15, 0.08), dark, [0, 0.69, -0.43]);
	add(pack, box(0.06, 0.05, 0.03), paint(WHITE), [0, 0.76, -0.47]);
	for (const x of [-0.14, 0.14])
		add(pack, new TorusGeometry(0.25, 0.028, 5, 18), dark, [x, 0.78, 0]).rotation.y = Math.PI / 2;
	return melt(pack, cloth);
}

/** The avatar's figure: a body that bobs, two feet, a tail and a backpack. A hat goes over the ears, but not over an antenna, a crown or a horn. */
export function avatarBody(kind: number, color: number, hat = 0) {
	const look = kind % 6;
	const [shirt, trousers, pack] = CLOTHES[color % 8].map(paint);
	const [skin, dark, white] = [palette.avatar[color % 8], DARK, WHITE].map(paint);

	const parts = new Group();
	add(parts, new CapsuleGeometry(0.27, 0.34, 4, 12), shirt, [0, 0.62, 0]);
	add(parts, new CylinderGeometry(0.276, 0.276, 0.07, 14, 1, true), white, [0, 0.66, 0]); // a stripe
	const seat = new SphereGeometry(0.285, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
	add(parts, seat, trousers, [0, 0.45, 0]);
	add(parts, new CylinderGeometry(0.285, 0.285, 0.07, 14, 1, true), trousers, [0, 0.485, 0]);
	add(parts, new SphereGeometry(0.3, 16, 12), skin, [0, 1.2, 0]);
	for (const x of [-0.11, 0.11]) add(parts, new SphereGeometry(0.04, 6, 5), dark, [x, 1.24, 0.27]);
	if (!hat || look < 3) top(parts, look, skin);

	const body = new Group();
	const worn = hatBody(hat);
	worn.position.y = HEAD;
	const [tail, bag] = [tailOf(look, skin), backpack(CLOTHES[color % 8][2])];
	body.add(melt(parts, cloth), worn, tail, bag);
	const group = new Group().add(body);
	const feet = [-0.13, 0.13].map((x) => add(group, ball(0.12), pack, [x, 0.12, 0.02]));
	return { group, body, feet, tail, bag };
}
