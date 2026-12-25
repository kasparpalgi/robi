import {
	DataTexture,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	RedFormat,
	RepeatWrapping
} from 'three';

// The open sea of the speedboat race: slow swells, and a net of light that drifts on it, as in a cartoon.
// Flat, so it costs no more than the island's own sea: the waves are only light.

const N = 128;

/** How near each point is to the edge between two cells of a pattern that repeats: 1 on the edge. */
function netOfLight() {
	const side = 6; // cells
	const points = Array.from({ length: side * side }, (_, i) => {
		const jitter = (k: number) => Math.abs(Math.sin(i * k + k) * 43758.5) % 1;
		return [(i % side) + jitter(12.98), Math.floor(i / side) + jitter(78.23)];
	});
	const wrap = (d: number) => Math.min(Math.abs(d), side - Math.abs(d));
	const data = new Uint8Array(N * N);
	for (let i = 0; i < N * N; i++) {
		const [x, y] = [((i % N) / N) * side, (Math.floor(i / N) / N) * side];
		let [first, second] = [9, 9];
		for (const [px, py] of points) {
			const d = Math.hypot(wrap(x - px), wrap(y - py));
			if (d < first) [first, second] = [d, first];
			else if (d < second) second = d;
		}
		data[i] = 255 * Math.max(0, 1 - (second - first) * 2.2);
	}
	const net = new DataTexture(data, N, N, RedFormat);
	net.wrapS = net.wrapT = RepeatWrapping;
	net.magFilter = LinearFilter;
	net.minFilter = LinearMipmapLinearFilter;
	net.anisotropy = 4;
	net.generateMipmaps = true;
	net.needsUpdate = true;
	return net;
}

export function createWater() {
	const uniforms = { time: { value: 0 }, net: { value: netOfLight() } };
	const material = new MeshStandardMaterial({ roughness: 0.4 });
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec2 vSea;')
			.replace(
				'#include <begin_vertex>',
				'#include <begin_vertex>\nvSea = (modelMatrix * vec4(position, 1.0)).xz;'
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				varying vec2 vSea;
				uniform float time;
				uniform sampler2D net;`
			)
			.replace(
				'#include <color_fragment>',
				`vec2 swell = vec2(dot(vSea, vec2(0.42, 0.3)) + time * 0.9, dot(vSea, vec2(-0.25, 0.5)) + time * 0.7);
				float high = 0.5 + 0.25 * (sin(swell.x) + sin(swell.y));
				vec2 bent = vSea + 0.35 * sin(vSea.yx * 0.9 + time * 0.8);
				float a = texture2D(net, bent * 0.055 + time * vec2(0.006, 0.004)).r;
				float b = texture2D(net, bent * 0.083 - time * vec2(0.005, 0.007)).r;
				vec3 water = mix(vec3(0.02, 0.33, 0.62), vec3(0.06, 0.55, 0.78), high);
				float light = smoothstep(0.62, 0.95, a) * 0.35 + smoothstep(0.75, 1.0, a * 0.5 + b * 0.5) * 0.5;
				diffuseColor.rgb = mix(water, vec3(0.75, 0.97, 1.0), light * (0.35 + 0.65 * high));`
			)
			.replace(
				'#include <normal_fragment_maps>',
				`vec3 up = normalize(vec3(-0.07 * cos(swell.x), 1.0, -0.09 * cos(swell.y)));
				normal = normalize((viewMatrix * vec4(up, 0.0)).xyz);`
			);
	};
	const mesh = new Mesh(new PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2), material);
	mesh.receiveShadow = true;
	return { mesh, update: (t: number) => void (uniforms.time.value = t % 3000) };
}
