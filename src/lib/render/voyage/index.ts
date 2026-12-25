import {
	Group,
	InstancedMesh,
	Matrix4,
	MeshBasicMaterial,
	OctahedronGeometry,
	Vector3
} from 'three';
import { DOORS, PLACES } from '#lib/sim/voyage/isle.ts';
import { blockAt, isSolid, type GameEvent, type World } from '#lib/sim/world.ts';
import { createStars } from '../quest/stars.ts';
import { createDrops } from '../sea/drops.ts';
import type { V } from '../sea/parts.ts';
import { createShip } from './ship.ts';
import { createFalls, createFloes, createSnow } from './winter.ts';

// The second island (sim/voyage/) besides its blocks, objects and animals: the ship, the winter, its stars, and golden
// sparkles where a secret place has not been found. Reads the world; never changes it.

const LIGHTS = [0xffd23f, 0xff6b9d, 0x5ad1ff, 0x9be15d];
const ROUND = 7; // sparkles at each place
const PARTY = 6; // seconds of fireworks when all are found
const LOW = -0.38; // radians: under a roof the camera comes down, and looks in by the way the child came

export function createVoyageView(world: World) {
	const group = new Group();
	const drops = createDrops();
	const [ship, falls, snow, floes, stars] = [
		createShip(),
		createFalls(drops),
		createSnow(),
		createFloes(),
		createStars()
	];
	const sparkles = new InstancedMesh(
		new OctahedronGeometry(0.17),
		new MeshBasicMaterial({ color: 0xffe066 }),
		ROUND * PLACES.length
	);
	sparkles.frustumCulled = false;
	const [matrix, scale] = [new Matrix4(), new Vector3()];
	group.add(ship.group, falls.group, snow.points, floes.group, stars.group, sparkles, drops.mesh);
	let party = 0;
	let low = 0;
	let rocket = 0; // seconds until the next one
	const any = (spread: number) => (Math.random() - 0.5) * 2 * spread;

	function sparkle(found: readonly string[]) {
		const t = performance.now() / 1000;
		PLACES.forEach((place, p) => {
			const [x, y, z] = DOORS[place];
			for (let i = 0; i < ROUND; i++) {
				const a = (i / ROUND) * Math.PI * 2 + t * 0.8;
				const size = found.includes(place) ? 0 : 0.6 + 0.5 * Math.sin(t * 5 + i * 1.7);
				matrix.makeRotationY(t * 2 + i).scale(scale.setScalar(size));
				const up = y + 0.8 + (i % 4) * 0.5;
				matrix.setPosition(x + 0.5 + Math.cos(a) * 0.9, up, z + 0.5 + Math.sin(a) * 0.9);
				sparkles.setMatrixAt(p * ROUND + i, matrix);
			}
		});
		sparkles.instanceMatrix.needsUpdate = true;
	}

	return {
		group,
		look: ship.look,
		/** How much higher the camera stands than the child has set it. */
		tilt: () => low,
		changed(events: GameEvent[]) {
			for (const e of events) {
				if (e.t !== 'secret') continue;
				drops.firework([e.at[0], e.at[1] + 1.4, e.at[2]], LIGHTS);
				if (world.voyage?.found.length === PLACES.length) party = PARTY;
			}
		},
		update(dt: number, feet: readonly number[]) {
			const { voyage } = world;
			group.visible = voyage !== null;
			if (!voyage) {
				party = low = 0;
				drops.clear();
				return ship.update(dt, null);
			}
			ship.update(dt, voyage);
			const bow = ship.bow();
			if (bow && Math.random() < dt * 30) drops.spray(bow, 3, 1.4, 1.6, [0, 1]);
			falls.update(dt);
			snow.update(feet);
			floes.update();
			stars.update(dt, voyage.stars);
			const [x, y, z] = feet.map((v) => Math.floor(v + 0.01));
			const roof = [2, 3, 4, 5].some((up) => isSolid(blockAt(world, x, y + up, z)));
			low += ((roof ? LOW : 0) - low) * (1 - Math.exp(-dt * 4));
			sparkle(voyage.found);
			party -= dt;
			if (party > 0 && (rocket -= dt) < 0) {
				rocket = 0.5;
				const at: V = [feet[0] + any(7), feet[1] + 6 + Math.random() * 3, feet[2] + any(7)];
				drops.firework(at, LIGHTS);
			}
			drops.update(dt, 0);
		}
	};
}
