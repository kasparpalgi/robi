import { CircleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import { CROUCH, HOP, SPLAT, type King } from '#lib/sim/quest/king.ts';
import { ease, turnBy, type V } from '../sea/parts.ts';
import { JAM, kingBody } from './jam.ts';

// The Jam King on the island: he squashes before a hop and as he lands, shrinks as he is washed, and shows with a ring
// where he will land. And the puddles that he leaves.

const LYING = 5; // seconds until a puddle is gone
const flat = (color: number, opacity: number) =>
	new MeshBasicMaterial({ color, transparent: true, opacity, side: DoubleSide, depthWrite: false });

export function createKing() {
	const group = new Group();
	const king = kingBody();
	const ring = new Group();
	const edge = new Mesh(
		new RingGeometry(SPLAT - 0.22, SPLAT, 48).rotateX(-Math.PI / 2),
		flat(0xff3d6e, 0.95)
	);
	const fill = new Mesh(new CircleGeometry(SPLAT - 0.2, 40).rotateX(-Math.PI / 2), flat(JAM, 0.35));
	ring.add(edge, fill);
	const puddles = Array.from({ length: 4 }, () => {
		const puddle = new Mesh(new CircleGeometry(SPLAT, 18).rotateX(-Math.PI / 2), flat(JAM, 0));
		puddle.visible = false;
		group.add(puddle);
		return { puddle, age: LYING };
	});
	group.add(king, ring);
	king.visible = ring.visible = false;
	let next = 0;
	let landed = 9; // seconds since
	let last: King | null = null;

	return {
		group,
		splat(at: V) {
			landed = 0;
			const one = puddles[next++ % puddles.length];
			one.age = 0;
			one.puddle.position.set(at[0], at[1] + 0.05 + (next % 4) * 0.006, at[2]);
			one.puddle.rotation.y = next;
		},
		update(dt: number, now: King | null, to: readonly number[]) {
			for (const one of puddles) {
				one.age += dt;
				one.puddle.visible = one.age < LYING;
				one.puddle.scale.setScalar(Math.min(1, 0.4 + one.age * 5));
				one.puddle.material.opacity = 0.6 * Math.min(1, LYING - one.age);
			}
			king.visible = Boolean(now);
			ring.visible = Boolean(now?.hop);
			if (!now) return void (last = null);
			if (now !== last) king.position.set(...now.pos);
			last = now;
			landed += dt;
			const { hop } = now;
			const t = performance.now() / 1000;
			const { position: at } = king;
			at.set(
				...(now.pos.map(
					(v, i) => at.getComponent(i) + (v - at.getComponent(i)) * ease(22, dt)
				) as V)
			);
			const turn = Math.atan2(to[0] - at.x, to[2] - at.z);
			king.rotation.y += turnBy(king.rotation.y, turn) * ease(5, dt);
			// Low before a hop, long in the air, flat as he lands, and he wobbles like jelly.
			let tall = 1 + Math.sin(t * 5) * 0.03;
			if (hop && hop.t < 0) tall -= 0.35 * (1 + hop.t / CROUCH);
			else if (hop) tall += 0.25 * Math.sin((hop.t / HOP) * Math.PI);
			else tall -= 0.45 * Math.exp(-landed * 5) * Math.cos(landed * 16);
			const size = 0.75 + 0.6 * (now.jam / now.most);
			king.scale.set(size / Math.sqrt(tall), size * tall, size / Math.sqrt(tall));
			if (!hop) return;
			ring.position.set(hop.to[0], hop.to[1] + 0.09, hop.to[2]);
			const near = (hop.t + CROUCH) / (HOP + CROUCH);
			fill.scale.setScalar(Math.max(0.05, near)); // full when he is there
			edge.scale.setScalar(1 + 0.04 * Math.sin(t * 18));
		}
	};
}
