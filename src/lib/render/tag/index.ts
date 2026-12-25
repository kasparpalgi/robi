import { DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import { me } from '#lib/me.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';
import { fieldView } from '../match/parts.ts';
import { JAM_COLORS } from '../quest/jam.ts';
import { createDrops } from '../sea/drops.ts';
import type { V } from '../sea/parts.ts';

// Tag with jam (sim/tag/) besides the players and the robots, who wear the coats themselves (avatar.ts, robots.ts): a ring
// under this page's own player, a splash of jam on who is caught, and fireworks. Reads the world; never changes it.

const LIGHTS = [0xffd23f, 0xff6b9d, 0x5ad1ff];

export function createTagView(world: World) {
	const group = new Group();
	const drops = createDrops();
	const ring = new Mesh(
		new RingGeometry(0.5, 0.68, 28).rotateX(-Math.PI / 2),
		new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: DoubleSide })
	);
	group.add(ring, drops.mesh);
	return {
		group,
		/** Where the camera looks: at the whole garden, and it stands still. */
		look: (aspect: number) => (world.tag ? fieldView(world.tag.at, aspect) : null),
		changed(events: GameEvent[]) {
			for (const e of events) {
				if (e.t === 'caught')
					for (let i = 0; i < 22; i++) {
						const a = (i / 22) * Math.PI * 2;
						const v: V = [Math.sin(a) * 2.6, 3 + Math.random() * 2, Math.cos(a) * 2.6];
						drops.throwOne([e.at[0], e.at[1] + 0.8, e.at[2]], v, 0.12, 0.8, JAM_COLORS[i % 3]);
					}
				if (e.t !== 'tagWon') continue;
				for (const id of e.won) {
					const pos = (world.players.get(id) ?? world.robots.find((r) => r.id === id))?.pos;
					if (pos) drops.firework([pos[0], pos[1] + 3, pos[2]], LIGHTS);
				}
			}
		},
		update(dt: number) {
			group.visible = world.tag !== null;
			if (!world.tag) return drops.clear();
			const { pos } = world.players.get(me)!;
			const k = 1 - Math.exp(-dt * 25); // as the player (avatar.ts)
			const { position: at } = ring;
			const [x, z] = [pos[0] - at.x, pos[2] - at.z];
			const far = Math.hypot(x, z) > 3;
			at.set(at.x + x * (far ? 1 : k), world.tag.at[1] + 0.04, at.z + z * (far ? 1 : k));
			drops.update(dt, -2);
		}
	};
}
