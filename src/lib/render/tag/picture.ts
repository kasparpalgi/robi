import { Group, type Object3D } from 'three';
import { avatarBody } from '../avatarBody.ts';
import { palette } from '../palette.ts';
import { jamCoat } from '../quest/jam.ts';
import { robotBody } from '../robots.ts';
import { add, box, mat } from '../sea/parts.ts';

/** The picture of tag for its card: Kopp in a coat of jam runs after the child, round a hedge. */
export function tagBody(me: { look: number; color: number }): [Object3D, number[]] {
	const scene = new Group();
	add(scene, box(5.4, 0.3, 5.4), mat(palette.grass[0]), [0, -0.16, 0]);
	add(scene, box(2.4, 0.8, 0.9), mat(palette.blocks[4]), [-1, 0.4, -1.7]);
	const kopp = robotBody('kopp');
	const jam = jamCoat(1.42);
	jam.cover(0.6);
	kopp.add(jam.coat);
	kopp.position.set(-0.9, 0.12, 0.7);
	kopp.rotation.y = 1.3;
	const { group: child, feet } = avatarBody(me.look, me.color);
	child.position.set(1.2, 0.15, -0.5);
	child.rotation.y = 1.2;
	feet[0].position.z = 0.25;
	feet[1].position.z = -0.22;
	scene.add(kopp, child);
	return [scene, [2.9, 1.8, 2.9]];
}
