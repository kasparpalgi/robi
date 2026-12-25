import {
	CapsuleGeometry,
	ConeGeometry,
	CylinderGeometry,
	Float32BufferAttribute,
	Group,
	Mesh,
	type BufferGeometry,
	type MeshStandardMaterial
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FriendKind } from '#lib/shared/save.ts';
import { add, ball, box, mat, type V } from '../sea/parts.ts';

// The animals that the adventure (sim/quest/) and the second island (sim/voyage/) bring home, built from primitives: big heads, small bodies, all
// a block high and looking towards +z. The bear is bigger.

interface Look {
	fur: number;
	belly: number;
	ears: 'cat' | 'long' | 'round' | 'flop' | 'tuft' | null;
	size?: number;
}
const LOOKS: Record<FriendKind, Look> = {
	cat: { fur: 0xffb25e, belly: 0xfff3df, ears: 'cat' },
	pig: { fur: 0xffa9c0, belly: 0xffc9d8, ears: 'flop' },
	bunny: { fur: 0xf6f1ea, belly: 0xffffff, ears: 'long' },
	fox: { fur: 0xff7f3f, belly: 0xfff3df, ears: 'cat' },
	hedgehog: { fur: 0xe9c79c, belly: 0xf8e6cb, ears: 'round' },
	penguin: { fur: 0x3d4a6b, belly: 0xffffff, ears: null },
	bear: { fur: 0xa8703f, belly: 0xe2b98a, ears: 'round', size: 1.45 },
	owl: { fur: 0xb98a5e, belly: 0xfff3df, ears: 'tuft' }
};
const dark = mat(0x2f2b3a, { roughness: 0.25 });
const white = mat(0xffffff);
const [HEAD, FACE] = [0.66, 0.34]; // the height of the head's middle, and how far in front the face is

const painted = mat(0xffffff, { vertexColors: true });
/** All the parts as one mesh: the friends live on the island for good, and each part would be drawn by itself. */
function melt(body: Group): Mesh {
	const parts: BufferGeometry[] = [];
	body.updateMatrixWorld();
	body.traverse((part) => {
		if (!(part instanceof Mesh)) return;
		const shape: BufferGeometry = part.geometry.clone().applyMatrix4(part.matrixWorld);
		const { color } = part.material as MeshStandardMaterial;
		const colors = Array.from({ length: shape.getAttribute('position').count }, () =>
			color.toArray()
		);
		parts.push(shape.setAttribute('color', new Float32BufferAttribute(colors.flat(), 3)));
	});
	const mesh = new Mesh(mergeGeometries(parts), painted);
	mesh.castShadow = true;
	return mesh;
}

export function friendBody(kind: FriendKind): Group {
	const { fur, belly, ears, size = 1 } = LOOKS[kind];
	const skin = mat(fur);
	const pale = mat(belly);
	const orange = mat(0xff9a3c);
	const body = new Group();
	add(body, ball(0.27), skin, [0, 0.3, 0], [1, 1, 1.05]);
	add(body, ball(0.2), pale, [0, 0.28, 0.13], [0.9, 1, 0.85]);
	add(body, ball(0.32), skin, [0, HEAD, 0.05], [1.08, 0.95, 1]);
	for (const x of [-1, 1]) {
		add(body, ball(0.09), kind === 'penguin' ? orange : skin, [x * 0.13, 0.07, 0.1], [1, 0.7, 1.4]);
		add(body, ball(0.062), dark, [x * 0.13, HEAD + 0.04, FACE - 0.01], [1, 1.25, 0.6]);
		add(body, ball(0.022), white, [x * 0.13 + 0.02, HEAD + 0.075, FACE + 0.03]);
		add(body, ball(0.045), mat(0xff9db0), [x * 0.22, HEAD - 0.07, FACE - 0.06], [1, 0.6, 0.5]); // cheeks
		if (ears) ear(body, ears, x, skin, mat(kind === 'bunny' ? 0xffb9c8 : belly));
	}
	const nose = (at: V, scale: V, m = dark) => add(body, ball(0.05), m, at, scale);
	if (kind === 'pig') {
		add(body, new CylinderGeometry(0.1, 0.11, 0.1, 12), mat(0xff8fab), [
			0,
			HEAD - 0.05,
			FACE + 0.02
		]).rotation.x = Math.PI / 2;
		for (const x of [-0.035, 0.035]) add(body, ball(0.018), dark, [x, HEAD - 0.05, FACE + 0.075]);
		add(body, ball(0.06), skin, [0, 0.36, -0.29], [0.7, 0.7, 1.2]);
	} else if (kind === 'penguin') {
		add(body, ball(0.22), white, [0, HEAD - 0.02, 0.17], [1.05, 0.9, 0.75]);
		for (const x of [-0.12, 0.12]) add(body, ball(0.055), dark, [x, HEAD + 0.04, FACE - 0.01]);
		add(body, new ConeGeometry(0.07, 0.17, 8), orange, [0, HEAD - 0.06, FACE + 0.06]).rotation.x =
			Math.PI / 2;
		for (const x of [-1, 1])
			add(body, ball(0.13), skin, [x * 0.28, 0.32, 0], [0.35, 1.3, 0.8]).rotation.z = x * 0.35;
	} else if (kind === 'owl') {
		// Two big pale discs round big eyes, a small beak and wings.
		for (const x of [-1, 1]) {
			add(body, ball(0.16), pale, [x * 0.13, HEAD + 0.03, FACE - 0.1], [1, 1.05, 0.6]);
			add(body, ball(0.085), dark, [x * 0.13, HEAD + 0.04, FACE - 0.03], [1, 1.1, 0.6]);
			add(body, ball(0.03), white, [x * 0.13 + 0.025, HEAD + 0.08, FACE + 0.015]);
			add(body, ball(0.15), mat(0x8f6540), [x * 0.27, 0.34, -0.02], [0.4, 1.25, 0.9]).rotation.z =
				x * 0.2;
		}
		add(body, new ConeGeometry(0.05, 0.13, 6), orange, [0, HEAD - 0.06, FACE + 0.01]).rotation.x =
			Math.PI * 0.8;
	} else {
		add(body, ball(0.13), pale, [0, HEAD - 0.08, FACE - 0.07], [1.15, 0.8, 0.9]);
		nose([0, HEAD - 0.03, FACE + 0.045], [1, 0.8, 0.8]);
	}
	if (kind === 'bunny') add(body, ball(0.1), white, [0, 0.28, -0.29]);
	if (kind === 'cat' || kind === 'fox') {
		const thick = kind === 'fox' ? 0.12 : 0.055;
		add(body, new CapsuleGeometry(thick, 0.32, 4, 8), skin, [0, 0.45, -0.34]).rotation.x = -0.5;
		add(body, ball(thick * 1.05), pale, [0, 0.66, -0.45]);
	}
	if (kind === 'hedgehog') spikes(body);
	body.scale.setScalar(size);
	return new Group().add(melt(body));
}

function ear(
	to: Group,
	kind: NonNullable<Look['ears']>,
	x: number,
	skin: ReturnType<typeof mat>,
	inner: ReturnType<typeof mat>
) {
	if (kind === 'tuft') {
		add(to, new ConeGeometry(0.075, 0.24, 5), skin, [x * 0.21, HEAD + 0.31, 0.04]).rotation.z =
			-x * 0.55;
	} else if (kind === 'cat') {
		add(to, new ConeGeometry(0.11, 0.22, 4), skin, [x * 0.19, HEAD + 0.33, 0.03]).rotation.z =
			-x * 0.25;
		add(to, new ConeGeometry(0.06, 0.13, 4), inner, [x * 0.19, HEAD + 0.31, 0.08]).rotation.z =
			-x * 0.25;
	} else if (kind === 'long') {
		add(to, new CapsuleGeometry(0.065, 0.32, 4, 8), skin, [x * 0.12, HEAD + 0.46, 0]).rotation.z =
			-x * 0.16;
		add(to, new CapsuleGeometry(0.03, 0.24, 4, 8), inner, [
			x * 0.12,
			HEAD + 0.46,
			0.05
		]).rotation.z = -x * 0.16;
	} else if (kind === 'round') {
		add(to, ball(0.1), skin, [x * 0.24, HEAD + 0.24, 0]);
		add(to, ball(0.06), inner, [x * 0.24, HEAD + 0.24, 0.06]);
	} else {
		const flop = add(to, box(0.14, 0.16, 0.04), skin, [x * 0.2, HEAD + 0.27, 0.12]);
		flop.rotation.set(0.7, 0, -x * 0.3);
	}
}

/** Brown spikes all over the back. */
function spikes(to: Group) {
	const brown = mat(0x7a5638);
	const cone = new ConeGeometry(0.055, 0.2, 5);
	for (let i = 0; i < 26; i++) {
		const up = 1 - (i / 26) * 1.3; // from the top down
		const turn = i * 2.4;
		const out = Math.sqrt(Math.max(0, 1 - up * up));
		const dir: V = [Math.sin(turn) * out, up, -Math.abs(Math.cos(turn)) * out];
		const spike = add(to, cone, brown, [dir[0] * 0.33, 0.5 + dir[1] * 0.42, -0.06 + dir[2] * 0.33]);
		spike.quaternion.setFromUnitVectors(
			spike.up,
			spike.position
				.clone()
				.set(...dir)
				.normalize()
		);
	}
}
