import {
	BackSide,
	BufferGeometry,
	Color,
	DirectionalLight,
	Float32BufferAttribute,
	Fog,
	Group,
	HemisphereLight,
	Mesh,
	MeshBasicMaterial,
	Points,
	PointsMaterial,
	ShaderMaterial,
	SphereGeometry
} from 'three';
import { DAWN, SIZE, hourOf, type World } from '#lib/sim/world.ts';
import { palette } from './palette.ts';

// The sky, the sun and the stars, from the world's clock. The night is calm: blue, never black, so
// that a child still sees everything.

const CENTER = SIZE[0] / 2;
const [SUNSET, NIGHT] = [19.4, 21]; // o'clock

/** The look of an hour. Between two of these the colours blend. */
interface Look {
	hour: number;
	top: number;
	horizon: number;
	light: number; // the sun's colour, or the moon's
	sun: number; // how strong it is
	fill: number; // how strong the light from the whole sky is
	stars: number; // 0..1
}
const day = {
	top: palette.skyTop,
	horizon: palette.skyHorizon,
	light: palette.sun,
	sun: 3.2,
	fill: 1,
	stars: 0
};
const night = { top: 0x1b2550, horizon: 0x4a5a94, light: 0xa9bcff, sun: 0.9, fill: 0.55, stars: 1 };
const LOOKS: Look[] = [
	{ hour: 0, ...night },
	{ hour: 5, ...night },
	{ hour: 6.3, top: 0x7f9fd8, horizon: 0xffd2b0, light: 0xffc79a, sun: 1.8, fill: 0.8, stars: 0 },
	{ hour: 8, ...day },
	{ hour: 17.5, ...day },
	{ hour: 19.3, top: 0x7a86cc, horizon: 0xffb48a, light: 0xffb27a, sun: 1.9, fill: 0.8, stars: 0 },
	{ hour: 21, ...night },
	{ hour: 24, ...night }
];

/** The two looks an hour lies between, and how far it is from the first to the second. */
export function between(hour: number): [Look, Look, number] {
	const i = Math.max(
		1,
		LOOKS.findIndex((l) => l.hour > hour)
	);
	const [a, b] = [LOOKS[i - 1], LOOKS[i]];
	return [a, b, (hour - a.hour) / (b.hour - a.hour)];
}

/** A big inside-out sphere, light at the horizon and deeper overhead. */
function createDome() {
	const uniforms = { top: { value: new Color() }, horizon: { value: new Color() } };
	const material = new ShaderMaterial({
		uniforms,
		vertexShader: `varying float vHeight;
			void main() {
				vHeight = normalize(position).y;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}`,
		fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying float vHeight;
			void main() {
				gl_FragColor = vec4(mix(horizon, top, pow(max(vHeight, 0.0), 0.6)), 1.0);
				#include <colorspace_fragment>
			}`,
		side: BackSide,
		depthWrite: false
	});
	return { mesh: new Mesh(new SphereGeometry(600, 32, 16), material), uniforms };
}

function createSun(): DirectionalLight {
	const sun = new DirectionalLight();
	sun.target.position.set(CENTER, 0, CENTER);
	sun.castShadow = true;
	sun.shadow.mapSize.set(1024, 1024);
	sun.shadow.radius = 4;
	sun.shadow.bias = -0.0005;
	sun.shadow.normalBias = 0.03;
	Object.assign(sun.shadow.camera, {
		left: -48,
		right: 48,
		top: 48,
		bottom: -48,
		near: 1,
		far: 200
	});
	return sun;
}

/** Stars all over the upper half of the sky, spread evenly by the golden angle, and a moon. */
function createStars() {
	const at: number[] = [];
	for (let i = 0; i < 350; i++) {
		const up = 0.08 + 0.92 * ((i * 0.7548) % 1);
		const turn = i * 2.39996;
		const out = Math.sqrt(1 - up * up);
		at.push(out * Math.cos(turn) * 550, up * 550, out * Math.sin(turn) * 550);
	}
	const stars = new Points(
		new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3)),
		new PointsMaterial({
			color: 0xfff6d8,
			size: 3,
			sizeAttenuation: false,
			transparent: true,
			fog: false
		})
	);
	const moon = new Mesh(
		new SphereGeometry(26, 24, 16),
		new MeshBasicMaterial({ color: 0xfff3cf, transparent: true, fog: false })
	);
	moon.position.set(-190, 210, -420);
	return { stars, moon };
}

export function createSky(world: World) {
	const { mesh: dome, uniforms } = createDome();
	const { stars, moon } = createStars();
	const sun = createSun();
	const fill = new HemisphereLight(palette.hemiSky, palette.hemiGround, 1);
	const fog = new Fog(0, 100, 450);
	const high = new Group().add(dome, stars, moon);
	high.position.set(CENTER, 0, CENTER);
	const group = new Group().add(high, sun, sun.target, fill);
	const to = new Color();
	const blend = (c: Color, a: number, b: number, k: number) => c.setHex(a).lerp(to.setHex(b), k);

	return {
		group,
		fog,
		/** How bright it is, 0..1. */
		light: () => fill.intensity,
		/** Once a frame. `evening`, 0..1: how far a day hour is drawn towards the sunset (the end of a session), and 1..2: on into the night. */
		update(evening = 0) {
			const now = hourOf(world);
			const later =
				evening < 1 ? now + (SUNSET - now) * evening : SUNSET + (NIGHT - SUNSET) * (evening - 1);
			const hour = now >= DAWN && now < SUNSET ? later : now;
			const [a, b, k] = between(hour);
			const mix = (x: number, y: number) => x + (y - x) * k;
			blend(uniforms.top.value, a.top, b.top, k);
			blend(uniforms.horizon.value, a.horizon, b.horizon, k);
			fog.color.copy(uniforms.horizon.value);
			blend(sun.color, a.light, b.light, k);
			sun.intensity = mix(a.sun, b.sun);
			fill.intensity = mix(a.fill, b.fill);
			for (const m of [stars.material, moon.material]) m.opacity = mix(a.stars, b.stars);
			stars.visible = moon.visible = moon.material.opacity > 0;
			// Over the sky from one side to the other by day. At night the light is the moon's.
			const turn = hour >= 5.5 && hour <= 20.5 ? ((hour - 5.5) / 15) * Math.PI : Math.PI * 0.3;
			sun.position.set(CENTER - Math.cos(turn) * 55, 14 + Math.sin(turn) * 50, CENTER + 12);
		}
	};
}
