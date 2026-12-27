import {
	ConeGeometry,
	CylinderGeometry,
	Group,
	MeshBasicMaterial,
	SphereGeometry,
	type MeshStandardMaterial
} from 'three';
import type { Car, CarKind } from '#lib/shared/garage.ts';
import { palette } from '../palette.ts';
import { add, ball, box, mat } from '../sea/parts.ts';

// The rally cars to choose from (shared/garage.ts), each with its nose towards +z and open at the top: the driver sits in the middle, SITS high.
// They only look different.

/** How high the driver sits in each. */
export const SITS: Record<CarKind, number> = {
	buggy: 0.42,
	truck: 0.95,
	racer: 0.26,
	fire: 0.62,
	jam: 0.5
};
interface Axles {
	r: number; // of a wheel
	thick: number;
	x: number; // from the middle
	z: [front: number, back: number];
}
interface Paints {
	paint: MeshStandardMaterial;
	white: MeshStandardMaterial;
	dark: MeshStandardMaterial;
	steel: MeshStandardMaterial;
	light: MeshStandardMaterial;
	stop: MeshStandardMaterial;
}

const BODIES: Record<CarKind, (car: Group, paints: Paints) => Axles> = {
	buggy(car, { paint, white, dark, steel, light, stop }) {
		add(car, box(0.92, 0.12, 1.9), dark, [0, 0.3, 0]);
		for (const x of [-0.46, 0.46]) add(car, box(0.14, 0.36, 1.1), paint, [x, 0.5, -0.1]);
		add(car, box(0.96, 0.34, 0.66), paint, [0, 0.5, 0.72]).rotation.x = 0.14;
		add(car, box(0.24, 0.02, 0.68), white, [0, 0.69, 0.72]).rotation.x = 0.14; // a stripe
		add(car, box(0.96, 0.4, 0.4), paint, [0, 0.52, -0.76]);
		add(car, box(1.02, 0.16, 0.12), steel, [0, 0.36, 1.08]);
		for (const x of [-0.32, -0.11, 0.11, 0.32]) add(car, ball(0.085), light, [x, 0.56, 1.05]);
		for (const x of [-0.36, 0.36]) {
			add(car, box(0.06, 0.34, 0.12), dark, [x, 0.86, -0.86]);
			add(car, box(0.07, 0.62, 0.07), steel, [x * 1.2, 0.95, -0.5]);
			add(car, ball(0.06), stop, [x, 0.52, -0.97]);
		}
		add(car, box(0.94, 0.07, 0.07), steel, [0, 1.26, -0.5]); // the bar behind the driver
		add(car, box(1.16, 0.06, 0.34), white, [0, 1.05, -0.9]).rotation.x = -0.16; // the wing
		return { r: 0.32, thick: 0.27, x: 0.56, z: [0.7, -0.68] };
	},
	/** High up on very big wheels, with flames on the sides. */
	truck(car, { paint, white, dark, steel, light, stop }) {
		add(car, box(0.7, 0.14, 1.9), steel, [0, 0.66, 0]);
		for (const z of [0.72, -0.72]) add(car, box(1.1, 0.12, 0.12), dark, [0, 0.52, z]);
		for (const x of [-0.5, 0.5]) {
			add(car, box(0.12, 0.44, 1.2), paint, [x, 1.0, -0.12]);
			for (const [i, z] of [0.3, 0.02, -0.26].entries())
				add(car, new ConeGeometry(0.1, 0.42 - i * 0.07, 4).rotateX(-Math.PI / 2), white, [
					x * 1.12,
					1.02,
					z
				]);
			add(car, ball(0.13), light, [x * 0.62, 1.05, 1.08]);
			add(car, ball(0.08), stop, [x * 0.8, 1.02, -1.06]);
			add(car, new CylinderGeometry(0.05, 0.05, 0.95, 7), steel, [x * 0.96, 1.5, -0.8]); // the chimneys
		}
		add(car, box(1.06, 0.42, 0.62), paint, [0, 1.0, 0.76]);
		add(car, box(0.6, 0.2, 0.06), steel, [0, 0.92, 1.09]);
		add(car, box(1.06, 0.36, 0.56), paint, [0, 0.98, -0.76]);
		return { r: 0.52, thick: 0.44, x: 0.72, z: [0.76, -0.76] };
	},
	/** Long and low, with a wing at each end. */
	racer(car, { paint, white, dark, steel, light, stop }) {
		add(car, box(0.66, 0.16, 1.7), dark, [0, 0.2, -0.1]);
		add(car, box(0.42, 0.26, 0.8), paint, [0, 0.33, 0.8]).rotation.x = 0.14; // the nose
		add(car, box(0.14, 0.02, 0.82), white, [0, 0.475, 0.8]).rotation.x = 0.14;
		add(car, box(1.16, 0.05, 0.28), white, [0, 0.2, 1.24]);
		for (const x of [-0.56, 0.56]) {
			add(car, box(0.05, 0.17, 0.32), paint, [x, 0.26, 1.24]);
			add(car, box(0.26, 0.28, 0.86), paint, [x * 0.76, 0.34, -0.2]);
			add(car, box(0.05, 0.4, 0.36), paint, [x, 0.92, -1.02]);
			add(car, ball(0.06), light, [x * 0.3, 0.33, 1.2]);
		}
		add(car, box(0.34, 0.44, 0.62), paint, [0, 0.5, -0.72]); // the air box behind the driver
		add(car, box(1.12, 0.06, 0.34), white, [0, 1.02, -1.02]).rotation.x = -0.14;
		for (const x of [-0.12, 0.12]) add(car, box(0.05, 0.6, 0.12), steel, [x, 0.7, -1.02]);
		add(car, ball(0.07), stop, [0, 0.42, -1.05]);
		return { r: 0.31, thick: 0.34, x: 0.6, z: [0.74, -0.74] };
	},
	/** A ladder on the side, a hose behind, and blue lights. */
	fire(car, { paint, white, dark, steel, light, stop }) {
		add(car, box(0.96, 0.16, 2.1), dark, [0, 0.36, 0]);
		add(car, box(1.04, 0.52, 0.66), paint, [0, 0.7, 0.76]);
		add(car, box(1.06, 0.1, 0.68), white, [0, 0.62, 0.76]);
		add(car, box(1.04, 0.72, 0.66), paint, [0, 0.8, -0.78]);
		add(car, box(1.06, 0.1, 0.68), white, [0, 0.62, -0.78]);
		const blue = mat(0x4aa8ff, { emissive: 0x2a8cff, emissiveIntensity: 1.2 });
		for (const x of [-0.49, 0.49]) {
			add(car, box(0.08, 0.4, 0.9), paint, [x, 0.62, 0]);
			add(car, ball(0.1), light, [x * 0.7, 0.66, 1.1]);
			add(car, ball(0.07), stop, [x * 0.8, 0.6, -1.12]);
			add(car, new CylinderGeometry(0.09, 0.1, 0.16, 8), blue, [x * 0.7, 1.24, -0.62]);
			add(car, box(0.05, 0.06, 1.7), steel, [0.62 + x * 0.24, 1.2, -0.2]).castShadow = false; // the ladder
		}
		for (let i = 0; i < 6; i++)
			add(car, box(0.24, 0.04, 0.05), steel, [0.62, 1.2, -0.9 + i * 0.29]);
		add(
			car,
			new CylinderGeometry(0.22, 0.22, 0.16, 14).rotateX(Math.PI / 2),
			white,
			[-0.1, 0.86, -1.16]
		); // the hose, rolled up
		return { r: 0.36, thick: 0.28, x: 0.56, z: [0.76, -0.76] };
	},
	/** From the adventure: a big berry on wheels, with a leaf behind, and jam that runs down. */
	jam(car, { paint, white, dark, light, stop }) {
		add(car, box(0.8, 0.12, 1.7), dark, [0, 0.32, 0]);
		// The lower half of a ball, open for the driver.
		const half = new SphereGeometry(1, 16, 9, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58);
		add(
			car,
			half,
			mat(paint.color.getHex(), { side: 2, roughness: 0.2 }),
			[0, 0.9, 0],
			[0.62, 0.62, 1.1]
		);
		const jam = mat(0x7a3fb0, { roughness: 0.1 });
		for (let i = 0; i < 12; i++) {
			const a = (i / 12) * Math.PI * 2;
			const long = 0.15 + ((i * 7) % 5) * 0.03;
			add(
				car,
				ball(0.1),
				jam,
				[Math.sin(a) * 0.61, 1.0 - long / 2, Math.cos(a) * 1.08],
				[1.5, 1 + long * 5, 1.5]
			);
		}
		const leaf = mat(0x63b85a);
		for (const side of [-1, 0, 1]) {
			const one = add(car, new ConeGeometry(0.16, 0.7, 4), leaf, [side * 0.25, 1.28, -1.05]);
			one.rotation.set(-0.7, 0, side * -0.6);
		}
		for (const x of [-0.24, 0.24]) {
			add(car, ball(0.15), white, [x, 0.86, 1.02]); // its eyes are the lamps
			add(car, ball(0.075), light, [x, 0.86, 1.15]);
			add(car, ball(0.06), stop, [x, 0.6, -1.0]);
		}
		return { r: 0.34, thick: 0.26, x: 0.6, z: [0.62, -0.62] };
	}
};

/** One of the cars, its wheels, and the ground at 0. */
export function carBody({ kind, color }: Car) {
	const car = new Group();
	const paint = mat(palette.blocks[color], { roughness: 0.25 });
	const [white, dark, steel] = [mat(0xfffaf0), mat(0x34343f), mat(0x9aa0ad, { roughness: 0.3 })];
	const light = mat(0xfff3b0, { emissive: 0xffe07a, emissiveIntensity: 0.9 });
	const stop = mat(0xff5a4d, { emissive: 0xff2a1a, emissiveIntensity: 0.7 });
	const { r, thick, x, z } = BODIES[kind](car, { paint, white, dark, steel, light, stop });
	const tyre = new CylinderGeometry(r, r, thick, 14).rotateZ(Math.PI / 2);
	const hub = new CylinderGeometry(r * 0.47, r * 0.47, thick + 0.02, 6).rotateZ(Math.PI / 2);
	const wheels = z.flatMap((at) =>
		[-x, x].map((side) => {
			const wheel = new Group();
			wheel.position.set(side, r, at);
			const spins = new Group();
			add(spins, tyre, dark, [0, 0, 0]);
			add(spins, hub, white, [0, 0, 0]);
			wheel.add(spins);
			car.add(wheel);
			return { wheel, spins };
		})
	);
	return { car, wheels, radius: r };
}

/** The light of the lamps in front, at night. */
export function beam() {
	const glow = new MeshBasicMaterial({
		color: 0xfff0b0,
		transparent: true,
		opacity: 0.16,
		depthWrite: false
	});
	const beams = new Group();
	for (const x of [-0.28, 0.28])
		add(beams, new ConeGeometry(1.1, 6, 14, 1, true).rotateX(-Math.PI / 2), glow, [
			x,
			0.5,
			4
		]).castShadow = false;
	return beams;
}
