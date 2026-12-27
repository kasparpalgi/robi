import {
	DataTexture,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	MeshStandardMaterial,
	type MeshStandardMaterialParameters,
	PlaneGeometry,
	RedFormat,
	RepeatWrapping
} from 'three';

// The sea round the island and in the speedboat race, and the lake: slow swells, and a net of light that drifts on them, as in a cartoon.
// Flat, so it costs little: the waves are only light.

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
	const texture = new DataTexture(data, N, N, RedFormat);
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.anisotropy = 4;
	texture.generateMipmaps = true;
	texture.needsUpdate = true;
	return texture;
}

type Rgb = [number, number, number];
let net: DataTexture | null = null; // the same for all water

/** Water for any shape, from its colour in the hollows to that on the swells. `fine`: how much smaller than the sea's its waves are. */
export function waterStuff(
	deep: Rgb,
	high: Rgb,
	fine = 1,
	more: MeshStandardMaterialParameters = {}
) {
	net ??= netOfLight();
	const uniforms = {
		time: { value: 0 },
		net: { value: net },
		deepColor: { value: deep },
		highColor: { value: high },
		fine: { value: fine }
	};
	const material = new MeshStandardMaterial({ roughness: 0.4, ...more });
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec2 vSea;\nuniform float fine;')
			.replace(
				'#include <begin_vertex>',
				`#include <begin_vertex>
				vec4 seaAt = vec4(position, 1.0);
				#ifdef USE_INSTANCING
					seaAt = instanceMatrix * seaAt;
				#endif
				vSea = (modelMatrix * seaAt).xz * fine;`
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				varying vec2 vSea;
				uniform float time;
				uniform vec3 deepColor;
				uniform vec3 highColor;
				uniform sampler2D net;`
			)
			.replace(
				'#include <color_fragment>',
				`vec2 swell = vec2(dot(vSea, vec2(0.42, 0.3)) + time * 0.9, dot(vSea, vec2(-0.25, 0.5)) + time * 0.7);
				float high = 0.5 + 0.25 * (sin(swell.x) + sin(swell.y));
				vec2 bent = vSea + 0.35 * sin(vSea.yx * 0.9 + time * 0.8);
				float a = texture2D(net, bent * 0.055 + time * vec2(0.006, 0.004)).r;
				float b = texture2D(net, bent * 0.083 - time * vec2(0.005, 0.007)).r;
				vec3 water = mix(deepColor, highColor, high);
				float light = smoothstep(0.62, 0.95, a) * 0.35 + smoothstep(0.75, 1.0, a * 0.5 + b * 0.5) * 0.5;
				diffuseColor.rgb = mix(water, vec3(0.75, 0.97, 1.0), light * (0.35 + 0.65 * high));`
			)
			.replace(
				'#include <normal_fragment_maps>',
				`vec3 up = normalize(vec3(-0.07 * cos(swell.x), 1.0, -0.09 * cos(swell.y)));
				vec3 seen = normalize((viewMatrix * vec4(up, 0.0)).xyz);
				if (dot(normal, seen) > 0.7) normal = seen; // not on its sides`
			);
	};
	return { material, update: (t: number) => void (uniforms.time.value = t % 3000) };
}

/** The open sea. */
export function createWater() {
	const { material, update } = waterStuff([0.02, 0.33, 0.62], [0.06, 0.55, 0.78]);
	const mesh = new Mesh(new PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2), material);
	mesh.receiveShadow = true;
	return { mesh, update };
}
