import { DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import { me, meDrawn, myMate } from '#lib/me.ts';
import { mateOf } from '#lib/sim/players.ts';
import { nameOf } from '#lib/names.ts';
import { pausedBy } from '#lib/sim/aside.ts';
import { dirtyFor } from '#lib/sim/quest/wash.ts';
import type { Friend } from '#lib/sim/race.ts';
import { rideOf, roleOf } from '#lib/sim/races/types.ts';
import { inJam } from '#lib/sim/tag/tag.ts';
import type { Player, World } from '#lib/sim/world.ts';
import { avatarBody } from './avatarBody.ts';
import { createNameTag } from './nameTag.ts';
import { palette } from './palette.ts';
import { createVehicle } from './vehicle.ts';
import { createGear } from './quest/gear.ts';
import { carriedBlock, showCarried } from './race.ts';
import type { Pose, Rides } from './rides.ts';
import type { Walker } from './steps.ts';
import { createSledge, sledPose } from './voyage/sledge.ts';

// How the players' avatars move: they walk, hop, sit and carry. What they look like: avatarBody.ts.

const COAT = 24; // of the jam in tag: the head looks out
const OVER = 2.3; // where the name is: over the ears and the hats
const SITS = 0.72; // the size of one in a car: two fit side by side

/** A figure that walks to where it is told, `quick` to follow. `load` is the block in its hands. */
function createFigure(look: number, color: number, at: readonly number[], quick: number, hat = 0) {
	const { group, body, feet, tail, bag } = avatarBody(look, color, hat);
	const gear = createGear(body);
	const load = carriedBlock(1.95);
	body.add(load);
	const vehicle = createVehicle(group);
	const sledge = createSledge(SITS);
	const tag = createNameTag(palette.avatar[color % 8]);
	group.add(sledge, tag.group);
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
		/** The child's name over its head, and over what it carries there. */
		named() {
			tag.group.position.y = load.visible ? OVER + 0.5 : OVER;
			tag.show(nameOf(look, color));
		},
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
			tail.visible = bag.visible = true;
			// It wags as it runs, swings slowly as it stands, and flies up in a fall.
			tail.rotation.y = Math.sin(t * (walking ? 9 : 1.8)) * (0.22 + 0.3 * walking);
			const up = dt ? Math.max(-6, Math.min(6, moved[1] / dt)) : 0;
			tail.rotation.x += (up * 0.09 - tail.rotation.x) * (1 - Math.exp(-dt * 10));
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
			tail.visible = bag.visible = false; // there is no room for them behind its back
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
			figure.named();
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
		/** The second one at this computer (lib/pair.ts): the picture shows both. */
		mate() {
			const mate = myMate(world);
			return mate ? figureOf(mateOf(me), mate) : null;
		},
		/** Everybody on their own feet, where they are drawn. */
		walkers: (): Walker[] =>
			[...figures].flatMap(([id, { pos, group: one }]) => {
				const player = id === me ? meDrawn(world) : world.players.get(id);
				const rides =
					!player || player.seat || player.ride || (world.race && rideOf(world.race.game));
				return rides || !one.visible ? [] : [{ id, pos, onGround: player.onGround }];
			}),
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
				const who = world.race && roleOf(world.race, id);
				figure.vehicle.show(world, who, dt);
				figure.group.visible = !world.race || !rideOf(world.race.game) || who !== null; // the others stay on the island
				showCarried(figure.load, world, who);
				figure.named();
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
