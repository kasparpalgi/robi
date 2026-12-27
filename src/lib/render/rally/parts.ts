import { Color, InstancedMesh, type Matrix4 } from 'three';
import { rally } from '#lib/sim/races/rally.ts';
import { mat } from '../sea/parts.ts';

// Small helpers for what the rally draws.

/** The middle of the road of a lane, from the corner of the course. */
export const middle = (lane: number) => lane * rally.lane + rally.lane / 2 + 0.5;

/** Instances of one shape at many places, each in its own colour. */
export function many(
	shape: InstancedMesh['geometry'],
	places: { at: Matrix4; color: number }[],
	more = {}
) {
	const mesh = new InstancedMesh(shape, mat(0xffffff, more), places.length);
	const color = new Color();
	places.forEach(
		({ at, color: c }, i) => (mesh.setMatrixAt(i, at), mesh.setColorAt(i, color.setHex(c)))
	);
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	return mesh;
}
