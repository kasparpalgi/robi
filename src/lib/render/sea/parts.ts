import {
	BoxGeometry,
	Mesh,
	MeshStandardMaterial,
	SphereGeometry,
	type BufferGeometry,
	type Material,
	type Object3D
} from 'three';

// Small helpers for what the speedboat race (sim/races/boat.ts), the rally and the adventure (render/quest/) draw.

export type V = [number, number, number];
export const SURFACE = 0.8; // the sea's surface, above the corner of the course

export const mat = (color: number, more = {}) =>
	new MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...more });
export const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
export const ball = (r: number) => new SphereGeometry(r, 12, 9);

export function add(to: Object3D, g: BufferGeometry, m: Material, at: V, scale: V = [1, 1, 1]) {
	const mesh = new Mesh(g, m);
	mesh.position.set(...at);
	mesh.scale.set(...scale);
	mesh.castShadow = true;
	to.add(mesh);
	return mesh;
}

/** Goes to its goal like something on springs, or a boat on water: past it and back, a few times. */
export const spring = () => ({ at: 0, v: 0 });
export function sway(s: ReturnType<typeof spring>, to: number, dt: number) {
	const step = Math.min(dt, 0.05); // a slow frame must not throw it over
	s.v += ((to - s.at) * 60 - s.v * 4) * step;
	s.at += s.v * step;
}

/** How much of the way to a goal is gone in `dt` seconds. */
export const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
/** The short way round from one angle to another. */
export const turnBy = (from: number, to: number) =>
	Math.atan2(Math.sin(to - from), Math.cos(to - from));
