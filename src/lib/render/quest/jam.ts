import {
	ConeGeometry,
	CylinderGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	TorusGeometry
} from 'three';
import { add, ball, mat, type V } from '../sea/parts.ts';

// Purple jam, shiny and silly: a coat over an animal or a player, and the king himself.

export const JAM = 0x8b3fc7;
export const JAM_COLORS = [0x8b3fc7, 0xb45cf0, 0x6f2aa8];
export const jamStuff = () =>
	new MeshStandardMaterial({ color: JAM, roughness: 0.12, metalness: 0.05, emissive: 0x2c0a4a });

const white = mat(0xffffff, { roughness: 0.2, flatShading: false });
const dark = mat(0x1d1726, { roughness: 0.2, flatShading: false });

/** Two big eyes that look a little past each other. */
function eyes(to: Group, y: number, z: number, r: number) {
	for (const x of [-1, 1]) {
		add(to, ball(r), white, [x * r * 1.05, y, z]);
		add(to, ball(r * 0.45), dark, [x * r * (x < 0 ? 0.85 : 1.2), y - r * 0.1, z + r * 0.75]);
	}
}

/** Drops that hang round the lower edge of a ball. */
function drips(to: Group, stuff: MeshStandardMaterial, r: number, y: number, count: number) {
	for (let i = 0; i < count; i++) {
		const a = (i / count) * Math.PI * 2 + 0.4;
		const long = 0.7 + ((i * 7) % 5) / 6;
		add(
			to,
			ball(r * 0.22),
			stuff,
			[Math.sin(a) * r * 0.86, y, Math.cos(a) * r * 0.86],
			[1, long * 1.5, 1]
		);
	}
}

/** A coat of jam for something a block high. `cover(share)`: how much of it is left, 0..1. */
export function jamCoat(height = 1) {
	const coat = new Group();
	const stuff = jamStuff();
	const blob = new Group();
	add(blob, ball(0.5), stuff, [0, 0.52, 0.03], [1, 1.08, 1]);
	drips(blob, stuff, 0.5, 0.16, 9);
	eyes(blob, 0.72, 0.42, 0.15);
	const spots: Mesh[] = ([[0.3, 0.75, 0.1], [-0.28, 0.45, 0.2], [0.05, 0.3, -0.3]] as V[]).map((at, i) =>
		add(coat, ball(0.13), stuff, at, [1, 0.8 + 0.2 * i, 1])
	); // prettier-ignore
	coat.add(blob);
	coat.scale.setScalar(height);
	return {
		coat,
		cover(share: number) {
			coat.visible = share > 0;
			// The ball sinks down as it is washed away, and the head comes out. The last spots stay the longest.
			blob.visible = share > 0.3;
			blob.scale.set(0.8 + 0.3 * share, 0.35 + 0.75 * share, 0.8 + 0.3 * share);
			for (const s of spots) s.visible = share <= 0.85;
		}
	};
}

/** The king: a ball two blocks wide with a crown, standing on the ground. */
export function kingBody() {
	const king = new Group();
	const stuff = jamStuff();
	const gold = mat(0xffd23f, { roughness: 0.3, metalness: 0.3 });
	add(king, ball(1), stuff, [0, 0.95, 0], [1.1, 1, 1.1]);
	drips(king, stuff, 1.05, 0.3, 13);
	eyes(king, 1.3, 0.86, 0.27);
	const mouth = add(king, new TorusGeometry(0.26, 0.06, 6, 14, Math.PI), dark, [0, 0.92, 1]);
	mouth.rotation.z = Math.PI; // a smile: he only plays
	add(king, new CylinderGeometry(0.52, 0.46, 0.3, 12, 1), gold, [0, 1.98, 0]);
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * Math.PI * 2;
		add(king, new ConeGeometry(0.13, 0.34, 5), gold, [
			Math.sin(a) * 0.42,
			2.26,
			Math.cos(a) * 0.42
		]);
		add(king, ball(0.07), mat([0xff5a7a, 0x5ad1ff][i % 2]), [
			Math.sin(a) * 0.42,
			2.46,
			Math.cos(a) * 0.42
		]);
	}
	return king;
}
