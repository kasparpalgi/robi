import {
	BufferAttribute,
	Color,
	ConeGeometry,
	CylinderGeometry,
	Group,
	IcosahedronGeometry,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry
} from 'three';
import { widthOf } from '#lib/sim/course.ts';
import { rally } from '#lib/sim/races/rally.ts';
import { friendBody } from '../quest/friends.ts';
import { add, box, mat } from '../sea/parts.ts';
import { many } from './track.ts';

// What stands round the road of the rally: hills, a forest in its autumn colours, mountains with snow, and the animals of the
// adventure, who cheer. Only drawn, and measured from the corner of the course.

const [WIDTH, DEPTH] = [widthOf(rally), rally.depth];
const AUTUMN = [0x3f8f5a, 0x4fa565, 0x2f7d52, 0xe8963c, 0xd9622f, 0xf0bf45];
const KINDS = ['bear', 'cat', 'penguin', 'bunny', 'fox', 'pig', 'hedgehog', 'owl'] as const;
const FLAGS = [0xff5d73, 0xffd23f, 0x5ad1ff, 0x9be15d];

const some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5453) % 1;
/** How far a place is from the course. */
const off = (x: number, z: number) =>
	Math.hypot(Math.max(0, -x, x - WIDTH), Math.max(0, -z, z - DEPTH));
/** The hills: flat by the road, and higher the further from it. */
function hill(x: number, z: number) {
	const far = Math.max(0, off(x, z) - 5);
	const wave = 1 + 0.6 * Math.sin(x * 0.13 + 1) + 0.6 * Math.cos(z * 0.11);
	return Math.min(1, far / 26) * wave * 3.4;
}

function ground() {
	const plane = new PlaneGeometry(260, 260, 65, 65).rotateX(-Math.PI / 2).toNonIndexed();
	const at = plane.getAttribute('position');
	const colors = new Float32Array(at.count * 3);
	const color = new Color();
	for (let i = 0; i < at.count; i++)
		at.setY(i, hill(at.getX(i) + WIDTH / 2, at.getZ(i) + DEPTH / 2));
	for (let i = 0; i < at.count; i += 3) {
		color.setHex([0x86c96f, 0x92d178, 0x7abf66, 0x9ad67c][Math.floor(some(i) * 4)]);
		for (const k of [0, 1, 2]) color.toArray(colors, (i + k) * 3);
	}
	plane.setAttribute('color', new BufferAttribute(colors, 3));
	plane.computeVertexNormals();
	const mesh = new Mesh(plane, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
	mesh.position.set(WIDTH / 2, -0.03, DEPTH / 2);
	mesh.receiveShadow = true;
	return mesh;
}

function trees() {
	const [trunks, low, high]: { at: Matrix4; color: number }[][] = [[], [], []];
	for (let i = 0; i < 420; i++) {
		const [x, z] = [some(i) * 130 - 56, some(i + 500) * 160 - 62];
		const far = off(x, z);
		if (far < 4 || far > 62 || (z > DEPTH && Math.abs(x - WIDTH / 2) < 15)) continue; // behind the start is the camera
		const size = 0.9 + some(i + 900) * 0.9;
		const color = AUTUMN[Math.floor(some(i + 300) * AUTUMN.length)];
		const at = (up: number, wide = size) =>
			new Matrix4().makeScale(wide, size, wide).setPosition(x, hill(x, z) + up * size, z);
		trunks.push({ at: at(0.5), color: 0x7a5236 });
		low.push({ at: at(1.9), color });
		high.push({ at: at(3.3), color });
	}
	return [
		many(new CylinderGeometry(0.2, 0.28, 1.4, 6), trunks),
		many(new ConeGeometry(1.35, 2.3, 7), low),
		many(new ConeGeometry(0.95, 1.9, 7), high)
	];
}

function mountains() {
	const [rock, snow]: { at: Matrix4; color: number }[][] = [[], []];
	for (let i = 0; i < 22; i++) {
		const a = (i / 22) * Math.PI * 2;
		const [far, tall] = [150 + some(i + 70) * 45, 34 + some(i + 7) * 34];
		const [x, z] = [WIDTH / 2 + Math.sin(a) * far, DEPTH / 2 + Math.cos(a) * far];
		const wide = tall * (0.85 + some(i) * 0.3);
		rock.push({
			at: new Matrix4().makeScale(wide, tall, wide).setPosition(x, tall / 2 - 3, z),
			color: [0x7d8fb3, 0x8a9abd][i % 2]
		});
		snow.push({
			at: new Matrix4()
				.makeScale(wide * 0.31, tall * 0.31, wide * 0.31)
				.setPosition(x, tall * 0.85 - 2.7, z),
			color: 0xffffff
		});
	}
	return [many(new ConeGeometry(1, 1, 7), rock), many(new ConeGeometry(1, 1, 7), snow)].map(
		(mesh) => {
			mesh.castShadow = mesh.receiveShadow = false;
			return mesh;
		}
	);
}

/** The animals along the road, on bales of hay, with flags. */
function crowd() {
	const fans = [];
	const straw = mat(0xf0cd6a);
	for (let i = 0; i < 18; i++) {
		const right = i % 2;
		const row = Math.floor(i / 2);
		const z = [44, 42.4, 40.5, 33.5, 30.8, 19.5, 16.4, 6.5, 3.5][row];
		const spot = new Group();
		spot.position.set(right ? WIDTH + 1.6 : -1.6, 0, z);
		add(spot, box(1.3, 0.7, 1.2), straw, [0, 0.35, 0]);
		const fan = friendBody(KINDS[i % KINDS.length]);
		fan.position.y = 0.7;
		fan.rotation.y = right ? -1.3 : 1.3; // to the road, and a little to who comes
		const flag = new Group();
		flag.position.set(0.34, 0.35, 0.1);
		add(flag, new CylinderGeometry(0.025, 0.025, 0.9, 5), mat(0xfffaf0), [0, 0.45, 0]);
		add(flag, box(0.42, 0.28, 0.03), mat(FLAGS[i % 4]), [0.22, 0.75, 0]);
		fan.add(flag);
		spot.add(fan);
		fans.push({ spot, fan, flag, z });
	}
	return fans;
}

/** What the two robots that do not race stand on: the course has a wall there. */
function stand() {
	const shelf = new Group();
	add(shelf, box(WIDTH, 0.96, 1.2), mat(0xc98d57), [WIDTH / 2, 0.48, 0.3]);
	for (let i = 0; i < 9; i++)
		add(shelf, box(0.9, 0.5, 0.06), mat(FLAGS[i % 4]), [WIDTH / 2 + (i - 4) * 1.85, 0.5, 0.92]);
	return shelf;
}

export function createForest() {
	const group = new Group();
	const fans = crowd();
	const stones = many(
		new IcosahedronGeometry(0.6, 0),
		Array.from({ length: 40 }, (_, i) => {
			const [x, z] = [i % 2 ? WIDTH + 2.8 + some(i) * 4 : -2.8 - some(i) * 4, some(i + 33) * DEPTH];
			const size = 0.4 + some(i + 66) * 0.8;
			return {
				at: new Matrix4().makeScale(size, size * 0.7, size).setPosition(x, 0.1, z),
				color: [0xb9bcc4, 0xe86a6a, 0x9ed36a][i % 3]
			};
		})
	);
	group.add(ground(), ...trees(), ...mountains(), stones, stand(), ...fans.map((f) => f.spot));
	return {
		group,
		/** The nearer a car, the higher they jump. `cars`: how far from the far end each is. */
		update(t: number, cars: number[], party: boolean) {
			for (const [i, { fan, flag, z }] of fans.entries()) {
				const near = Math.min(...cars.map((c) => Math.abs(c - z)));
				const joy = party ? 1 : Math.max(0.15, 1 - near / 14);
				fan.position.y = 0.7 + Math.abs(Math.sin(t * 6 + i * 1.7)) * 0.55 * joy;
				flag.rotation.z = Math.sin(t * 9 + i) * 0.5 * joy;
			}
		}
	};
}
