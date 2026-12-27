import { CylinderGeometry, Group, type Object3D } from 'three';
import { avatarBody } from '../avatarBody.ts';
import { palette } from '../palette.ts';
import { add, ball, mat, type V } from '../sea/parts.ts';
import { friendBody } from './friends.ts';
import { createGear } from './gear.ts';
import { jamCoat, kingBody } from './jam.ts';

/** The picture of the adventure for its card: the child washes a cat, and the king looks on. */
export function questBody(me: { look: number; color: number }): [Object3D, number[]] {
	const scene = new Group();
	add(scene, new CylinderGeometry(2.6, 2.6, 0.3, 32), mat(palette.grass[0]), [0, -0.15, 0]);
	const king = kingBody();
	king.position.set(-0.55, 0, -1);
	king.rotation.y = 0.5;
	const { group, body } = avatarBody(me.look, me.color);
	createGear(body).show(0, true, 0);
	const [child, cat]: [V, V] = [[-1.2, 0, 1.15], [1.05, 0, 0.75]]; // prettier-ignore
	group.position.set(...child);
	group.rotation.y = Math.atan2(cat[0] - child[0], cat[2] - child[2]) - 0.25;
	const wet = friendBody('cat');
	const jam = jamCoat();
	jam.cover(0.45);
	wet.add(jam.coat);
	wet.position.set(...cat);
	wet.rotation.y = 0.5;
	wet.scale.setScalar(1.25);
	scene.add(king, group, wet);
	for (let i = 0; i < 12; i++) {
		const k = 0.28 + (i / 11) * 0.62;
		const at = child.map((v, axis) => v + (cat[axis] - v) * k) as V;
		at[1] = 0.85 + 0.9 * k * (1 - k) - 0.15 * k;
		add(scene, ball(0.075), mat(i % 3 ? 0x4fc3f7 : 0xffffff), at);
	}
	return [new Group().add(scene), [2.9, 2.6, 2.9]];
}
