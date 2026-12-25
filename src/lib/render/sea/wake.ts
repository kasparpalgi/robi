import {
	BufferAttribute,
	BufferGeometry,
	DataTexture,
	DoubleSide,
	DynamicDrawUsage,
	LinearFilter,
	Mesh,
	MeshBasicMaterial,
	RepeatWrapping
} from 'three';
import { SURFACE } from './parts.ts';

// The V of foam behind a boat: a ribbon through where its stern has been, wider the longer ago that was.
// So it is long behind a fast boat, and gone behind one that stands.

const LONG = 40; // points
const EVERY = 0.045; // seconds
const LIFE = LONG * EVERY;

/** Across the ribbon: two bright arms, and between them the churned water of the motor. */
function foam() {
	const [w, h] = [64, 32];
	const data = new Uint8Array(w * h * 4).fill(255);
	for (let i = 0; i < w * h; i++) {
		const across = Math.abs(((i % w) + 0.5) / w - 0.5) * 2; // 0 in the middle, 1 at the edge
		const speck = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
		const arm = Math.max(0, 1 - Math.abs(across - 0.84) / 0.15);
		const churn = Math.max(0, 1 - across / 0.45) * (0.35 + 0.65 * speck);
		data[i * 4 + 3] = 255 * Math.min(1, arm * (0.7 + 0.3 * speck) + churn * 0.7);
	}
	const map = new DataTexture(data, w, h);
	map.wrapT = RepeatWrapping;
	map.magFilter = map.minFilter = LinearFilter;
	map.needsUpdate = true;
	return map;
}
let map: DataTexture | undefined;

export function createWake() {
	const geometry = new BufferGeometry();
	const array = (size: number) =>
		new BufferAttribute(new Float32Array(LONG * 2 * size), size).setUsage(DynamicDrawUsage);
	const [position, uv, color] = [array(3), array(2), array(4)];
	geometry.setAttribute('position', position);
	geometry.setAttribute('uv', uv);
	geometry.setAttribute('color', color);
	geometry.setIndex(
		Array.from({ length: LONG - 1 }, (_, i) => [0, 1, 2, 1, 3, 2].map((k) => k + i * 2)).flat()
	);
	const mesh = new Mesh(
		geometry,
		new MeshBasicMaterial({
			map: (map ??= foam()),
			vertexColors: true,
			transparent: true,
			depthWrite: false,
			side: DoubleSide
		})
	);
	mesh.frustumCulled = false;
	let trail: { x: number; z: number; yaw: number; power: number; age: number; v: number }[] = [];
	let since = 0;
	let length = 0; // of the way it has gone, for the specks

	return {
		mesh,
		/** `power`, 0..1: how fast the boat goes. */
		update(dt: number, [x, y, z]: readonly number[], yaw: number, power: number) {
			for (const p of trail) p.age += dt;
			since += dt;
			const last = trail[1] ?? trail[0];
			if (last) length = last.v + Math.hypot(x - last.x, z - last.z) * 0.4;
			const now = { x, z, yaw, power, age: 0, v: length };
			if (since >= EVERY || trail.length < 2) {
				since = 0;
				trail.unshift(now);
				trail.length = Math.min(trail.length, LONG);
			} else trail[0] = now; // the first one stays at the stern
			for (let i = 0; i < LONG; i++) {
				const p = trail[Math.min(i, trail.length - 1)];
				const half = 0.4 + p.age * 1.05;
				const [sx, sz] = [Math.cos(p.yaw) * half, -Math.sin(p.yaw) * half];
				position.setXYZ(i * 2, p.x - sx, y + SURFACE + 0.03, p.z - sz);
				position.setXYZ(i * 2 + 1, p.x + sx, y + SURFACE + 0.03, p.z + sz);
				uv.setXY(i * 2, 0, p.v);
				uv.setXY(i * 2 + 1, 1, p.v);
				const alpha = p.power * Math.max(0, 1 - p.age / LIFE);
				for (const k of [0, 1]) color.setXYZW(i * 2 + k, 1, 1, 1, alpha);
			}
			position.needsUpdate = uv.needsUpdate = color.needsUpdate = true;
		},
		clear: () => void (trail = [])
	};
}
