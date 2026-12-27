import { Group, type Object3D } from 'three';
import { avatarBody } from '../avatarBody.ts';
import { palette } from '../palette.ts';
import { robotBody } from '../robots.ts';
import { add, box, mat } from '../sea/parts.ts';
import { footBall, goalBody } from './parts.ts';

/** The picture of football for its card: the child has kicked, and Kopp is in the goal. */
export function matchBody(me: { look: number; color: number }): [Object3D, number[]] {
	const scene = new Group();
	const goal = goalBody(0);
	goal.position.set(-1.6, 0, 0);
	add(scene, box(6, 0.3, 6), mat(palette.grass[0]), [0, -0.16, 0]);
	const kopp = robotBody('kopp');
	kopp.position.set(-1.3, 0, -0.9);
	kopp.rotation.y = 1.4;
	const { group: child, feet } = avatarBody(me.look, me.color);
	child.position.set(1.7, 0, 1.2);
	child.rotation.y = -1.2;
	feet[0].position.set(-0.13, 0.3, 0.35); // it has just kicked
	const ball = footBall();
	ball.position.set(0.4, 0.75, 1);
	ball.scale.setScalar(1.3);
	scene.add(goal, kopp, child, ball);
	return [scene, [4, 2.4, 4]];
}
