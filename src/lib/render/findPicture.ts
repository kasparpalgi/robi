import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { defOf } from '#lib/sim/catalog/index.ts';
import { avatarBody } from './avatarBody.ts';
import { palette } from './palette.ts';
import { buildBody } from './parts.ts';

// The picture at the end of "Loe ja leia": the two of them with the things they have found.

const WIDE = 1.7; // blocks: every thing is made this big
/** Where the things stand, round the two in the middle. */
const PLACES = [
	[-1.2, -2.7],
	[1.2, -2.7],
	[-2.9, -0.8],
	[2.9, -0.8],
	[-2, 1.8],
	[2, 1.8]
];
const TURN = Math.atan2(0.8, 1.1); // to the camera (thumbnails.ts)

type Avatar = { look: number; color: number };

export function foundBody(two: [Avatar, Avatar], things: string[]): [Object3D, number[]] {
	const all = new Group();
	const grass = new MeshStandardMaterial({ color: palette.grass[0] });
	const ground = new Mesh(new CylinderGeometry(3.9, 3.9, 0.4, 40), grass);
	ground.position.y = -0.2;
	all.add(ground);
	for (const [i, id] of things.entries()) {
		const def = defOf(id)!;
		const body = new Group().add(buildBody(def, [], { stage: 3, on: true }));
		const [x, z] = PLACES[i];
		body.scale.setScalar(WIDE / Math.max(...def.footprint));
		body.position.set(x, 0, z);
		all.add(body);
	}
	for (const [i, { look, color }] of two.entries()) {
		const { group } = avatarBody(look, color);
		group.position.set(i ? 0.6 : -0.6, 0, 0.6);
		group.scale.setScalar(1.3);
		all.add(group);
	}
	all.rotation.y = TURN;
	return [new Group().add(all), [5.6, 1.4, 5.6]];
}
