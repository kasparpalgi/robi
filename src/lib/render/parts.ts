import {
	BufferGeometry,
	CanvasTexture,
	ConeGeometry,
	CylinderGeometry,
	ExtrudeGeometry,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	SRGBColorSpace,
	Shape as Outline,
	SphereGeometry,
	BoxGeometry,
	type Material
} from 'three';
import type { ObjectInstance, Size } from '#lib/shared/save.ts';
import type { ObjectDef, Part, Shape } from '#lib/sim/catalog/index.ts';
import { palette } from './palette.ts';

// Draws an object from its parts: unit shapes, scaled to each part's size, in cached materials.

export const SCALE: Record<Size, number> = { S: 0.75, M: 1, L: 1.3 };

/** A triangle prism of size 1, high at its back (−z) and level at its front. */
function wedge(): BufferGeometry {
	const side = new Outline().moveTo(-0.5, -0.5).lineTo(0.5, -0.5).lineTo(-0.5, 0.5).closePath();
	const g = new ExtrudeGeometry(side, { depth: 1, bevelEnabled: false });
	return g.translate(0, 0, -0.5).rotateY(-Math.PI / 2);
}

const makers: Record<Shape, () => BufferGeometry> = {
	box: () => new BoxGeometry(1, 1, 1),
	cylinder: () => new CylinderGeometry(0.5, 0.5, 1, 16),
	sphere: () => new SphereGeometry(0.5, 16, 12),
	cone: () => new ConeGeometry(0.5, 1, 16),
	pyramid: () => new ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), // a square base, edges along x and z
	wedge
};
const geometries = new Map<Shape, BufferGeometry>();
const geometry = (shape: Shape) => {
	let g = geometries.get(shape);
	if (!g) geometries.set(shape, (g = makers[shape]()));
	return g;
};

const materials = new Map<string, Material>();
function material(hex: number, glow: boolean): Material {
	const key = `${hex}${glow ? 'g' : ''}`;
	let m = materials.get(key);
	if (!m)
		materials.set(
			key,
			(m = new MeshStandardMaterial({
				color: hex,
				roughness: 0.75,
				flatShading: true,
				emissive: glow ? hex : 0,
				emissiveIntensity: glow ? 0.9 : 0
			}))
		);
	return m;
}

/** A letter block: a white side with a coloured edge and a big letter, the same on every side. */
function lettered(hex: number, code: number): Material {
	const key = `${hex}:${code}`;
	let m = materials.get(key);
	if (!m) {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 128;
		const c = canvas.getContext('2d')!;
		c.fillStyle = `#${hex.toString(16).padStart(6, '0')}`;
		c.fillRect(0, 0, 128, 128);
		c.fillStyle = '#fffdf6';
		c.fillRect(12, 12, 104, 104);
		c.fillStyle = '#3b3b4f';
		c.font = '800 84px system-ui, sans-serif';
		c.textAlign = 'center';
		c.fillText(String.fromCharCode(code), 64, 98); // on a line: Õ, Ä, Ö and Ü have dots above
		const map = new CanvasTexture(canvas);
		map.colorSpace = SRGBColorSpace;
		materials.set(key, (m = new MeshStandardMaterial({ map, roughness: 0.75 })));
	}
	return m;
}

/** The see-through look of an object that has not been placed yet: white, or red when it does not fit. */
const ghosts = [true, false].map(
	(ok) =>
		new MeshBasicMaterial({
			color: ok ? 0xffffff : 0xff5050,
			transparent: true,
			opacity: 0.55,
			depthWrite: false
		})
);

type State = ObjectInstance['state'];
/** Is a part with this `when` drawn, given the object's state? */
export function shown(when: Part['when'], state: State): boolean {
	const on = Boolean(state?.on);
	const stage = Number(state?.stage ?? 0);
	return when === undefined || (when === 'on' ? on : when === 'off' ? !on : stage >= when);
}

/** The parts of an object that are visible now, in its own footprint's coordinates. `ghost`: see-through, white or red. */
export function buildBody(
	def: ObjectDef,
	colors: readonly number[],
	state: State,
	ghost?: { ok: boolean }
): Group {
	const body = new Group();
	for (const p of def.parts) {
		if (!shown(p.when, state)) continue;
		const hex =
			p.slot !== undefined
				? palette.blocks[colors[p.slot] ?? def.colors[p.slot]]
				: (p.hex ?? 0xffffff);
		const look = p.letter && state?.letter ? lettered(hex, Number(state.letter)) : null;
		const mesh = new Mesh(
			geometry(p.shape),
			ghost ? ghosts[ghost.ok ? 0 : 1] : (look ?? material(hex, Boolean(p.glow)))
		);
		mesh.position.set(...p.at);
		mesh.scale.set(...p.size);
		if (p.rot) mesh.rotation.set(...p.rot);
		mesh.castShadow = mesh.receiveShadow = !ghost;
		body.add(mesh);
	}
	body.position.set(-def.footprint[0] / 2, 0, -def.footprint[2] / 2); // so the footprint's middle is the origin
	return body;
}
