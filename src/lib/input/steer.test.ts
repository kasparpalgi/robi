import { describe, expect, it } from 'vitest';
import { steerCommand } from './steer.ts';

const none = { x: 0, y: 0, jump: false };

describe('steerCommand', () => {
	it('walks forward where the camera looks, and right of it on the right key', () => {
		// The camera looks along -z (screen up is -z, screen right is +x).
		expect(steerCommand({ ...none, y: 1 }, none, [0, -1])).toEqual({
			t: 'steer',
			x: 0,
			z: -1,
			jump: false
		});
		expect(steerCommand({ ...none, x: 1 }, none, [0, -1])).toEqual({
			t: 'steer',
			x: 1,
			z: 0,
			jump: false
		});
		// Turned a quarter: the camera looks along +x, so right is +z.
		const cmd = steerCommand({ ...none, x: 1 }, none, [1, 0]);
		expect(cmd.x).toBeCloseTo(0);
		expect(cmd.z).toBeCloseTo(1);
	});

	it('keeps a diagonal and the keys plus the stick to length 1, and lets the stick walk slower', () => {
		const diagonal = steerCommand({ x: 1, y: 1, jump: false }, none, [0, -1]);
		expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(1);
		const half = steerCommand(none, { x: 0, y: 0.5, jump: true }, [0, -1]);
		expect(half).toEqual({ t: 'steer', x: 0, z: -0.5, jump: true });
	});
});
