import { Group, type Object3D } from 'three';
import { defOf } from '#lib/sim/catalog/index.ts';
import { avatarBody } from '../avatarBody.ts';
import { palette } from '../palette.ts';
import { buildBody } from '../parts.ts';
import { friendBody } from '../quest/friends.ts';
import { add, ball, box, mat } from '../sea/parts.ts';
import { shipBody } from './ship.ts';

/** The picture of the second island for its card: the ship at the snow, and the child with the owl and the snowman. */
export function voyageBody(me: { look: number; color: number }): [Object3D, number[]] {
	const scene = new Group();
	const snow = mat(palette.snow[0]);
	add(scene, box(7, 0.3, 7), mat(palette.water), [0, -0.35, 0]);
	add(scene, box(4.4, 0.5, 7), snow, [-1.3, -0.05, 0]);
	add(scene, ball(1.7), snow, [-1.7, 0, -1.9], [1.1, 1.5, 1]);
	const ship = new Group().add(shipBody());
	ship.scale.setScalar(0.62);
	ship.position.set(1.95, -0.4, 0.1);
	const child = avatarBody(me.look, me.color).group;
	child.position.set(0.1, 0.2, 1.1);
	const owl = friendBody('owl');
	owl.position.set(-0.5, 0.2, 2);
	const man = new Group().add(buildBody(defOf('snowman')!, [], undefined));
	man.position.set(-1.5, 0.2, 0.8);
	for (const one of [child, owl, man]) one.rotation.y = 0.6; // to the camera
	scene.add(ship, child, owl, man);
	return [scene, [3.7, 2.1, 3.7]];
}
