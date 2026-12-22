import { PerspectiveCamera } from 'three';
import { expect, it } from 'vitest';
import { emptyWorld } from '#lib/sim/world.ts';
import { createCameraRig } from './camera.ts';

const FEET = [32, 10, 32];

function setup() {
	const rig = createCameraRig(new PerspectiveCamera(), emptyWorld(1));
	/** Seconds go by, with the avatar looking along −z, walking `speed` blocks a second along x. */
	const pass = (seconds: number, speed = 0) => {
		for (let t = 0; t < seconds; t += 0.05) {
			FEET[0] += speed * 0.05;
			rig.update(0.05, FEET, Math.PI, false);
		}
		return rig.forward();
	};
	pass(1);
	return { rig, pass };
}

it('stays where the child turned it, and swings back only when the avatar walks', () => {
	const { rig, pass } = setup();
	rig.orbit(200, 0);
	const [x, z] = rig.forward();
	expect(Math.hypot(x, z + 1)).toBeGreaterThan(0.5);
	expect(pass(10)).toEqual([x, z]);
	expect(pass(5, 1)[1]).toBeCloseTo(-1, 1);
});

it('looks towards what it is asked to, until it is let go', () => {
	const { rig, pass } = setup();
	rig.face([FEET[0] - 10, 10, 32]);
	expect(pass(6)[0]).toBeCloseTo(-1, 1);
	rig.face(null);
	expect(pass(6)[1]).toBeCloseTo(-1, 1);
});
