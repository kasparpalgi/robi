import {
	CapsuleGeometry,
	ConeGeometry,
	CylinderGeometry,
	DoubleSide,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	RingGeometry,
	SphereGeometry,
	type BufferGeometry,
	type Material,
	type Object3D
} from 'three';
import { me, meDrawn } from '#lib/me.ts';
import { pausedBy } from '#lib/sim/aside.ts';
import { dirtyFor } from '#lib/sim/quest/wash.ts';
import type { Friend } from '#lib/sim/race.ts';
import { rideOf } from '#lib/sim/races/types.ts';
import { inJam } from '#lib/sim/tag/tag.ts';
import type { Player, World } from '#lib/sim/world.ts';
import { createVehicle } from './vehicle.ts';
import { palette } from './palette.ts';
import { createGear } from './quest/gear.ts';
import { hatBody } from './quest/hats.ts';
import { carriedBlock, showCarried } from './race.ts';
import type { Pose, Rides } from './rides.ts';
import { createSledge, sledPose } from './voyage/sledge.ts';

// The players' avatars: each a round, friendly low-poly character built from primitives. 6 looks (what is
// on its head) × 8 colours, chosen in ui/AvatarPicker.svelte.

const COAT = 24; // of the jam in tag: the head looks out
const SITS = 0.72; // the size of one in a car: two fit side by side
const HEAD = 1.45; // where a hat sits

const part = (g: BufferGeometry, m: Material, x = 0, y = 0, z = 0) => {
	const mesh = new Mesh(g, m);
	mesh.position.set(x, y, z);
	mesh.castShadow = true;
	return mesh;
};

/** What each look wears on its head: cat ears, bunny ears, bear ears, an antenna, a crown, a unicorn horn. */
function topOf(look: number, skin: MeshStandardMaterial): Object3D[] {
	const ears = (g: BufferGeometry, x: number, y: number, tilt: number) =>
		[-1, 1].map((s) => {
			const ear = part(g, skin, s * x, y, 0);
			ear.rotation.z = -s * tilt;
			return ear;
		});
	const gold = new MeshStandardMaterial({ color: 0xffd966, roughness: 0.5 });
	switch (look % 6) {
		case 0:
			return ears(new ConeGeometry(0.1, 0.22, 4), 0.16, 1.5, 0.35);
		case 1:
			return ears(new CapsuleGeometry(0.06, 0.3, 3, 6), 0.1, 1.62, 0.15);
		case 2:
			return ears(new SphereGeometry(0.1, 8, 6), 0.2, 1.42, 0);
		case 3:
			return [
				part(new CylinderGeometry(0.015, 0.015, 0.2, 5), gold, 0, 1.52),
				part(new SphereGeometry(0.05, 8, 6), gold, 0, 1.65)
			];
		case 4:
			return [part(new CylinderGeometry(0.18, 0.14, 0.14, 5), gold, 0, 1.5)];
		default:
			return [part(new ConeGeometry(0.06, 0.26, 6), gold, 0, 1.58)];
	}
}

/** The avatar's figure: a body that bobs, and two feet. A hat goes over the ears, but not over an antenna, a crown or a horn. */
export function avatarBody(look: number, color: number, hat = 0) {
	const skin = new MeshStandardMaterial({ color: palette.avatar[color % 8], roughness: 0.7 });
	const dark = new MeshStandardMaterial({ color: 0x3b3b4f, roughness: 0.6 });
	const light = new MeshStandardMaterial({ color: 0xfff7ea, roughness: 0.8 });

	const body = new Group();
	body.add(
		part(new CapsuleGeometry(0.27, 0.34, 4, 10), skin, 0, 0.62),
		part(new SphereGeometry(0.3, 14, 10), skin, 0, 1.2),
		part(new SphereGeometry(0.17, 10, 8), light, 0, 0.55, 0.19),
		part(new SphereGeometry(0.04, 6, 5), dark, -0.11, 1.24, 0.27),
		part(new SphereGeometry(0.04, 6, 5), dark, 0.11, 1.24, 0.27),
		...(hat && look % 6 > 2 ? [] : topOf(look, skin))
	);
	const worn = hatBody(hat);
	worn.position.y = HEAD;
	body.add(worn);
	const feet = [-0.13, 0.13].map((x) => part(new SphereGeometry(0.12, 8, 6), skin, x, 0.12, 0.02));
	const group = new Group();
	group.add(body, ...feet);
	return { group, body, feet };
}

/** A figure that walks to where it is told, `quick` to follow. `load` is the block in its hands. */
function createFigure(look: number, color: number, at: readonly number[], quick: number, hat = 0) {
	const { group, body, feet } = avatarBody(look, color, hat);
	const gear = createGear(body);
	const load = carriedBlock(1.95);
	body.add(load);
	const vehicle = createVehicle(group);
	const sledge = createSledge(SITS);
	group.add(sledge);
	const figure = {
		look,
		color,
		hat,
		gear,
		group,
		vehicle,
		sledge,
		load,
		pos: [...at] as [number, number, number],
		yaw: Math.PI,
		/** `faces`: what it looks at, wherever it walks. `carried`: it stands still on something that moves. */
		walk(
			dt: number,
			to: readonly number[],
			yawns = false,
			faces?: readonly number[],
			carried = false
		) {
			const k = 1 - Math.exp(-dt * quick);
			const moved = [0, 1, 2].map((i) => (to[i] - figure.pos[i]) * k);
			for (let i = 0; i < 3; i++) figure.pos[i] += moved[i];
			const speed = dt ? Math.hypot(moved[0], moved[2]) / dt : 0;
			if (speed > 0.4 || faces) {
				const [dx, dz] = faces ? [0, 2].map((i) => faces[i] - figure.pos[i]) : [moved[0], moved[2]];
				const turn = Math.atan2(dx, dz) - figure.yaw;
				figure.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 14));
			}
			// Walk bob and leg swing while moving; a slow breath while standing.
			const t = performance.now() / 1000;
			const walking = carried ? 0 : Math.min(speed / 4, 1);
			body.position.y = Math.abs(Math.sin(t * 11)) * 0.07 * walking + Math.sin(t * 2) * 0.012;
			body.rotation.z = Math.sin(t * 11) * 0.08 * walking;
			// A yawn every four seconds: it leans back and stretches.
			const yawn = yawns ? Math.max(0, Math.sin((t * Math.PI) / 2)) ** 2 : 0;
			body.rotation.x = -0.35 * yawn;
			body.scale.y = 1 + 0.12 * yawn;
			feet[0].position.z = 0.02 + Math.sin(t * 11) * 0.16 * walking;
			feet[1].position.z = 0.02 - Math.sin(t * 11) * 0.16 * walking;
			group.position.set(...figure.pos);
			group.rotation.set(0, figure.yaw, 0);
			group.scale.setScalar(1);
		},
		/** In its seat in a car or a boat. `faces`: what it washes from there. */
		sit(dt: number, { at, yaw, pitch }: Pose, faces?: readonly number[]) {
			figure.pos = [...at];
			const to = faces ? Math.atan2(faces[0] - at[0], faces[2] - at[2]) : yaw;
			const turn = Math.atan2(Math.sin(to - figure.yaw), Math.cos(to - figure.yaw));
			figure.yaw += turn * (1 - Math.exp(-dt * 14));
			body.position.y = Math.sin((performance.now() / 1000) * 3) * 0.015;
			body.rotation.set(0, 0, 0);
			body.scale.y = 1;
			group.position.set(...at);
			group.rotation.set(faces ? 0 : pitch, figure.yaw, 0, 'YXZ');
			group.scale.setScalar(SITS);
		}
	};
	return figure;
}

/** The friend in the other lane of a race (sim/race.ts), while there is one. */
export function createFriend(world: World) {
	const group = new Group();
	let friend: Friend | null = null;
	let figure: ReturnType<typeof createFigure> | null = null;
	return {
		group,
		update(dt: number) {
			const now = world.race?.friend ?? null;
			if (now !== friend) {
				friend = now;
				group.clear();
				// Its place comes 10 times a second: slower to follow than the child's own.
				figure = now && createFigure(now.look, now.color, now.pos, 12);
				if (figure) group.add(figure.group);
			}
			if (!now || !figure) return;
			figure.walk(dt, now.pos);
			figure.vehicle.show(world, 'friend', dt);
			showCarried(figure.load, world, 'friend');
		}
	};
}

/** An avatar for each player, and the ring that shows where a tap sent this page's own. Reads the world; never changes it. */
export function createAvatars(world: World, rides: Rides) {
	const group = new Group();
	const figures = new Map<string, ReturnType<typeof createFigure>>();
	function figureOf(id: string, { avatar: { look, color }, hat, pos }: Player) {
		const old = figures.get(id);
		if (old?.look === look && old.color === color && old.hat === hat) return old;
		if (old) group.remove(old.group); // it has chosen another avatar, or a hat
		const figure = createFigure(look, color, old?.pos ?? pos, 25, hat); // the world ticks 20 times a second: this smooths the steps
		figures.set(id, figure);
		group.add(figure.group);
		return figure;
	}

	const ring = new Mesh(
		new RingGeometry(0.28, 0.4, 24),
		new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: DoubleSide })
	);
	ring.rotation.x = -Math.PI / 2;
	ring.visible = false;
	group.add(ring);

	return {
		group,
		/** This page's own avatar: the camera follows it. */
		mine: () => figureOf(me, meDrawn(world)),
		update(dt: number) {
			for (const [id, { group: gone }] of figures)
				if (!world.players.has(id)) (group.remove(gone), figures.delete(id));
			const onDeck = Boolean(world.voyage && world.voyage.step !== 'here');
			for (const [id, one] of world.players) {
				const player = id === me ? meDrawn(world) : one;
				const figure = figureOf(id, player);
				const quest = !pausedBy(world) && world.quest;
				const washes = quest && one.wash?.on ? one.wash.id : null;
				const dirty = washes ? dirtyFor(world, id).find((d) => d.id === washes) : undefined;
				const seat = one.seat && rides.seat(one.seat);
				const sleds = player.ride?.kind === 'sled' ? player.ride.t : null; // down the mountain of the second island
				figure.sledge.visible = sleds !== null;
				if (sleds !== null) figure.sit(dt, sledPose(sleds, figure.pos, dt));
				else if (seat) figure.sit(dt, seat, dirty?.pos);
				else figure.walk(dt, player.pos, player.away, dirty?.pos, onDeck);
				figure.gear.show(dt, Boolean(quest), quest ? one.jam : inJam(world, id) ? COAT : 0);
				const who = id === world.race?.by ? 'child' : null;
				figure.vehicle.show(world, who, dt);
				figure.group.visible = !world.race || !rideOf(world.race.game) || who !== null; // the others stay on the island
				showCarried(figure.load, world, who);
			}
			const { target } = meDrawn(world);
			ring.visible = target !== null;
			if (target) {
				const pulse = 1 + Math.sin((performance.now() / 1000) * 6) * 0.12;
				ring.position.set(target[0] + 0.5, target[1] + 0.06, target[2] + 0.5);
				ring.scale.set(pulse, pulse, 1);
			}
		}
	};
}
