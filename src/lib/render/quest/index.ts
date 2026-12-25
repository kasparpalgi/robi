import { Group } from 'three';
import { pausedBy } from '#lib/sim/aside.ts';
import { dirtyFor } from '#lib/sim/quest/wash.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';
import { createDrops } from '../sea/drops.ts';
import { JAM_COLORS } from './jam.ts';
import { createKing } from './king.ts';
import { createStars } from './stars.ts';

// What the adventure with the animals in jam (sim/quest/) draws besides the animals and the players: rain of jam, water,
// stars, the king and the fireworks at the end. Reads the world; never changes it.

const WATER = [0x4fc3f7, 0xa5e6ff, 0xffffff];
const LIGHTS = [0xffd23f, 0xff6b9d, 0x5ad1ff, 0x9be15d];
const RAIN = 4; // seconds
const FALLS = 14; // blocks a second, each second: the water
const KING_VIEW = 13; // blocks: the camera steps back, so that the ring is seen
export const MUZZLE = [0.84, 0.76] as const; // of the blaster: up, and in front of the player

export function createQuestView(world: World) {
	const group = new Group();
	const drops = createDrops();
	const king = createKing();
	const stars = createStars();
	group.add(drops.mesh, king.group, stars.group);
	let rain = 0;
	let rocket = 0; // seconds until the next one
	let flow = 0; // drops that are due
	const any = (spread: number) => (Math.random() - 0.5) * 2 * spread;

	/** Water from everybody who washes something, in a bow. */
	function jets(dt: number) {
		flow = Math.min(4, flow + dt * 60);
		for (const [id, p] of world.players) {
			if (!p.wash?.on) continue;
			const dirty = dirtyFor(world, id).find((d) => d.id === p.wash!.id);
			if (!dirty) continue;
			const [dx, dz] = [dirty.pos[0] - p.pos[0], dirty.pos[2] - p.pos[2]];
			const far = Math.hypot(dx, dz) || 1;
			const [up, ahead] = MUZZLE;
			const from = [p.pos[0] + (dx / far) * ahead, p.pos[1] + up, p.pos[2] + (dz / far) * ahead];
			const to = [dirty.pos[0], dirty.pos[1] + (dirty.id === 'king' ? 1.1 : 0.55), dirty.pos[2]];
			const time = 0.16 + far * 0.045;
			for (let i = 0; i < Math.floor(flow); i++) {
				const v = [0, 1, 2].map((k) => (to[k] - from[k]) / time + any(0.35));
				v[1] += (FALLS * time) / 2;
				const start: [number, number, number] = [from[0], from[1], from[2]];
				drops.throwOne(
					start,
					[v[0], v[1], v[2]],
					0.07 + Math.random() * 0.06,
					time * 1.08,
					WATER[i % 3],
					FALLS
				);
			}
			if (Math.random() < dt * 14) drops.spray([to[0], to[1], to[2]], 2, 1.6, 2.2);
		}
		flow %= 1;
	}

	return {
		group,
		/** How far back the camera stands, when it is not as always. */
		away: () => (world.quest?.king && !pausedBy(world) ? KING_VIEW : undefined),
		changed(events: GameEvent[]) {
			for (const e of events) {
				if (e.t === 'questStep' && e.step === 'find') rain = RAIN;
				if (e.t === 'questOver') rocket = 0;
				if (e.t === 'splat') {
					king.splat(e.at);
					for (let i = 0; i < 26; i++) {
						const a = (i / 26) * Math.PI * 2;
						const v: [number, number, number] = [
							Math.sin(a) * 4,
							3 + Math.random() * 2,
							Math.cos(a) * 4
						];
						drops.throwOne([e.at[0], e.at[1] + 0.3, e.at[2]], v, 0.13, 0.8, JAM_COLORS[i % 3]);
					}
				}
				if (e.t === 'cleaned') {
					const [x, y, z] = e.at;
					drops.firework([x, y + 1, z], [...JAM_COLORS, ...LIGHTS]);
				}
			}
		},
		update(dt: number, feet: readonly number[]) {
			const { quest } = world;
			group.visible = !pausedBy(world);
			if (!group.visible) return;
			if (rain > 0) {
				rain -= dt;
				for (let i = 0; i < 3; i++) {
					const at: [number, number, number] = [feet[0] + any(11), feet[1] + 8, feet[2] + any(11)];
					drops.throwOne(at, [0, -3, 0], 0.1 + Math.random() * 0.12, 1.2, JAM_COLORS[i], 9);
				}
			}
			if (quest) jets(dt);
			if (quest?.step === 'party' && (rocket -= dt) < 0) {
				rocket = 0.55;
				const at: [number, number, number] = [
					feet[0] + any(7),
					feet[1] + 5 + Math.random() * 3,
					feet[2] + any(7)
				];
				const first = Math.floor(Math.random() * 4);
				drops.firework(at, [LIGHTS[first], LIGHTS[(first + 1) % 4], 0xffffff]);
			}
			king.update(dt, quest?.king ?? null, feet);
			stars.update(dt, quest?.stars ?? []);
			drops.update(dt, -2);
		}
	};
}
