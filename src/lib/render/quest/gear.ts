import { CylinderGeometry, Group, type Object3D } from 'three';
import { add, ball, box, mat } from '../sea/parts.ts';
import { jamCoat } from './jam.ts';

// What a player has on in the adventure: a water blaster in the hands, and jam after the king has landed on it. A propeller
// on a hat turns too.

const WASHED = 40; // ticks: with less jam than this left, it begins to come off

export function createGear(body: Object3D) {
	const blaster = new Group();
	const [blue, orange] = [mat(0x3f8cff), mat(0xff9a3c)];
	add(blaster, box(0.15, 0.17, 0.4), blue, [0, 0, 0]);
	add(blaster, ball(0.12), mat(0xa5e6ff, { roughness: 0.15 }), [0, 0.14, -0.06], [1, 0.9, 1.3]); // the tank
	add(blaster, new CylinderGeometry(0.045, 0.06, 0.2, 10), orange, [0, 0.01, 0.28]).rotation.x =
		Math.PI / 2;
	add(blaster, box(0.07, 0.16, 0.08), orange, [0, -0.14, -0.08]);
	blaster.position.set(0, 0.82, 0.42);
	blaster.visible = false;
	const jam = jamCoat(1.42);
	jam.cover(0);
	body.add(blaster, jam.coat);
	const spins = body.getObjectByName('spins');
	return {
		show(dt: number, armed: boolean, sticky: number) {
			blaster.visible = armed && !sticky;
			jam.cover(Math.min(1, sticky / WASHED));
			if (spins) spins.rotation.y += dt * 9;
		}
	};
}
