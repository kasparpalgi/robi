import { CylinderGeometry, Group, type Mesh } from 'three';
import type { Race } from '#lib/sim/race.ts';
import type { createDrops } from './drops.ts';
import { SURFACE, add, ball, box, ease, mat, turnBy, type V } from './parts.ts';

// Jassu, the family's Rottweiler: black, with a brown muzzle, eyebrows, chest and paws, and a red collar.
// He is a friend who wants to play: he paddles after a boat, shakes himself when he has caught it, and swims
// off with a ball in his mouth. When the race is over he sits on the pier beside the winner.

const SHAKE = 0.9; // seconds
const BALL = 4; // seconds that he has the ball
const HOP = 1.3; // seconds from the water to the pier
export const SEAT: V = [6.5, 1.22, 13.1]; // on the home pier, from the corner of the course

/** He looks towards +z. */
export function jassuBody() {
	const jassu = new Group();
	const black = mat(0x2b2730);
	const brown = mat(0xb5682f);
	const dark = mat(0x111116, { roughness: 0.2 });
	const white = mat(0xffffff);
	add(jassu, ball(0.42), black, [0, 0.42, -0.35], [0.95, 0.85, 1.5]);
	add(jassu, ball(0.3), brown, [0, 0.42, 0.2], [0.9, 0.8, 0.6]); // the chest
	add(jassu, new CylinderGeometry(0.3, 0.32, 0.12, 12), mat(0xff5a5a), [0, 0.72, 0.14]).rotation.x =
		0.5;
	const head = new Group();
	head.position.set(0, 1.02, 0.3);
	add(head, ball(0.36), black, [0, 0, 0], [1.05, 0.95, 1]);
	add(head, box(0.36, 0.24, 0.34), brown, [0, -0.1, 0.36]);
	add(head, ball(0.08), dark, [0, 0.02, 0.55], [1.3, 0.9, 0.8]);
	add(head, box(0.16, 0.05, 0.24), mat(0xff8fa3), [0, -0.25, 0.46]).rotation.x = 0.4; // the tongue
	const toy = add(head, ball(0.17), mat(0xffdf3a), [0, -0.16, 0.62]);
	toy.visible = false;
	const ears: Group[] = [];
	const paws: Mesh[] = [];
	for (const x of [-1, 1]) {
		add(head, ball(0.08), white, [x * 0.15, 0.1, 0.29]);
		add(head, ball(0.05), dark, [x * 0.15, 0.1, 0.36]);
		add(head, ball(0.055), brown, [x * 0.15, 0.23, 0.28]);
		const ear = new Group(); // it hangs from its top
		ear.position.set(x * 0.3, 0.22, -0.02);
		add(ear, box(0.1, 0.32, 0.2), black, [x * 0.05, -0.15, 0]);
		ear.rotation.z = x * 0.35;
		head.add(ear);
		ears.push(ear);
		paws.push(add(jassu, ball(0.13), brown, [x * 0.3, 0.25, 0.4]));
	}
	const tail = new Group();
	tail.position.set(0, 0.62, -0.88);
	add(tail, box(0.09, 0.4, 0.09), black, [0, 0.18, 0]);
	jassu.add(head, tail);
	return { jassu, head, tail, ears, paws, toy };
}

export function createJassu(drops: ReturnType<typeof createDrops>) {
	const { jassu, head, tail, ears, paws, toy } = jassuBody();
	jassu.scale.setScalar(1.4);
	jassu.rotation.order = 'YXZ';
	let [shake, play, over] = [0, 0, 0];
	let from: V | null = null; // where he jumped out of the water

	return {
		group: jassu,
		/** He has caught a boat. */
		caught: () => void ([shake, play] = [SHAKE, BALL]),
		update(dt: number, t: number, { dog, step, at: [x0, y0, z0] }: Race, fresh: boolean) {
			if (fresh) [shake, play, over, from] = [0, 0, 0, null];
			jassu.visible = Boolean(dog);
			if (!dog) return;
			const { position: at, rotation: turn } = jassu;
			if (fresh || at.y < y0) at.set(...dog.pos);
			shake = Math.max(0, shake - dt);
			play = Math.max(0, play - dt);
			const ends = step === 'over';
			let sits = 0;
			if (ends) {
				from ??= [at.x, at.y, at.z];
				over += dt;
				const k = Math.min(1, over / HOP);
				const seat = SEAT.map((v, i) => v + [x0, y0, z0][i]);
				const up = Math.sin(k * Math.PI) * 1.6 + (k === 1 ? Math.abs(Math.sin(t * 5)) * 0.12 : 0);
				at.set(...(from.map((v, i) => v + (seat[i] - v) * k) as V));
				at.y += up;
				if (over > HOP && over - dt <= HOP) shake = SHAKE; // he is wet
				sits = ease(6, Math.max(0, over - HOP));
				turn.y += turnBy(turn.y, Math.PI) * ease(6, dt); // to the one who looks
			} else {
				const [dx, dz] = [dog.pos[0] - at.x, dog.pos[2] - at.z];
				if (Math.hypot(dx, dz) > 0.02) turn.y += turnBy(turn.y, Math.atan2(dx, dz)) * ease(8, dt);
				const k = ease(20, dt);
				at.set(at.x + dx * k, y0 + 0.36 + Math.sin(t * 5) * 0.05, at.z + dz * k);
				if (Math.random() < dt * 9)
					drops.spray([at.x, y0 + SURFACE, at.z], 2, 0.9, 1.8, [
						Math.sin(turn.y),
						Math.cos(turn.y)
					]);
			}
			const wet = shake / SHAKE; // strongest at once, then less
			turn.x = -0.12 - 0.45 * sits;
			turn.z = Math.sin(t * 38) * 0.35 * wet;
			if (wet && Math.random() < dt * 40) drops.spray([at.x, at.y + 1.2, at.z], 3, 3.4, 3.2);
			head.rotation.set(
				0.12 + 0.4 * sits,
				0,
				Math.sin(t * 3) * 0.12 + Math.sin(t * 38 + 1) * 0.4 * wet
			);
			ears.forEach((ear, i) => {
				const x = i * 2 - 1;
				const flap = ends ? 0.1 : 0.3;
				ear.rotation.z = x * (0.35 + flap * Math.abs(Math.sin(t * 5)) + 1.3 * wet);
			});
			paws.forEach((paw, i) => {
				const a = t * 11 + i * Math.PI; // one after the other
				const paddles = 1 - sits;
				paw.position.z = 0.4 + (0.12 + 0.2 * Math.sin(a)) * paddles;
				paw.position.y = 0.08 + (0.22 + 0.16 * Math.cos(a)) * paddles;
			});
			tail.rotation.z = Math.sin(t * 16) * 0.7;
			toy.visible = play > 0 && play < BALL - SHAKE;
		}
	};
}
