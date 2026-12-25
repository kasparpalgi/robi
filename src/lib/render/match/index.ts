import { Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import { RADIUS } from '#lib/sim/match/ball.ts';
import { lineOf } from '#lib/sim/match/field.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';
import { createDrops } from '../sea/drops.ts';
import type { V } from '../sea/parts.ts';
import { fieldBody, fieldView, footBall, teamColor } from './parts.ts';

// Football (sim/match/) besides the players and the robots: the ball, the goals, a ring in the colour of the side under
// everybody who plays, and fireworks for a goal. Reads the world; never changes it.

const SMOOTH = 25; // as the players (render/avatar.ts)
const GRASS = [0x7ccf5f, 0x9be15d, 0x5fae49];

export function createMatchView(world: World) {
	const group = new Group();
	const ball = footBall();
	const field = fieldBody();
	const drops = createDrops();
	group.add(ball, field, drops.mesh);
	const paint = [0, 1].map(
		(side) => new MeshBasicMaterial({ color: teamColor(side), transparent: true, opacity: 0.9 })
	);
	const flat = new RingGeometry(0.42, 0.6, 28).rotateX(-Math.PI / 2);
	const rings = new Map<string, Mesh<RingGeometry, MeshBasicMaterial>>();
	const axis = new Vector3();
	let shown: World['match'] = null;

	/** Towards `to`, as smoothly as the figures go. A long way (a new start) at once. */
	function follow(at: Vector3, to: readonly number[], dt: number) {
		const goal = new Vector3(to[0], to[1], to[2]);
		if (at.distanceTo(goal) > 3) at.copy(goal);
		return at.lerp(goal, 1 - Math.exp(-dt * SMOOTH));
	}

	function ringOf(id: string) {
		let ring = rings.get(id);
		if (!ring) {
			ring = new Mesh(flat, paint[0]);
			rings.set(id, ring);
			group.add(ring);
		}
		return ring;
	}

	return {
		group,
		/** Where the camera looks: at the whole field, and it stands still. */
		look: (aspect: number) => (world.match ? fieldView(world.match.at, aspect) : null),
		changed(events: GameEvent[]) {
			const { match } = world;
			if (!match) return;
			for (const e of events) {
				const [x, y, z] = match.ball.pos;
				if (e.t === 'kicked')
					for (let i = 0; i < 7; i++) {
						const v: V = [
							(Math.random() - 0.5) * 3,
							2 + Math.random() * 1.5,
							(Math.random() - 0.5) * 3
						];
						drops.throwOne([x, y - RADIUS, z], v, 0.07, 0.5, GRASS[i % 3]);
					}
				if (e.t !== 'goal') continue;
				const at: V = [lineOf(match.at, 1 - e.side), y + 3, z];
				drops.firework(at, [teamColor(e.side), 0xffffff, 0xffd23f]);
			}
		},
		update(dt: number) {
			const { match } = world;
			group.visible = match !== null;
			if (!match) return void (shown = null);
			if (shown?.at !== match.at) {
				field.position.set(...match.at);
				ball.position.set(...match.ball.pos);
				drops.clear();
			}
			shown = match;
			const was = ball.position.clone();
			follow(ball.position, match.ball.pos, dt);
			const moved = ball.position.clone().sub(was);
			const far = Math.hypot(moved.x, moved.z);
			if (far > 1e-4 && far < 2)
				ball.rotateOnWorldAxis(axis.set(moved.z, 0, -moved.x).normalize(), far / RADIUS);
			for (const ring of rings.values()) ring.visible = false;
			for (const m of match.mates) {
				const pos = (world.players.get(m.id) ?? world.robots.find((r) => r.id === m.id))?.pos;
				if (!pos) continue;
				const ring = ringOf(m.id);
				ring.visible = true;
				ring.material = paint[m.side];
				follow(ring.position, [pos[0], match.at[1] + 0.04, pos[2]], dt);
			}
			drops.update(dt, -2);
		}
	};
}
