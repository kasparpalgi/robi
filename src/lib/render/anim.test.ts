import { describe, expect, it } from 'vitest';
import { catalog } from '#lib/sim/catalog/index.ts';
import { lengthOf, poseAt } from './anim.ts';

describe('poseAt', () => {
	const actions = [...new Set(Object.values(catalog).map((d) => d.tap))];

	it.each(actions)('%s moves, and is over after its length', (action) => {
		const length = lengthOf(action);
		expect(length).toBeGreaterThan(0.3);
		expect(poseAt(action, length)).toBeNull();
		const poses = Array.from({ length: 20 }, (_, i) => poseAt(action, (i / 20) * length));
		expect(poses.every((p) => p !== null && Object.values(p).every(Number.isFinite))).toBe(true);
	});

	it('drives a car out and back to where it started', () => {
		const far = Math.max(...Array.from({ length: 32 }, (_, i) => poseAt('drive', i / 10)!.z));
		expect(far).toBeCloseTo(4, 1);
		expect(poseAt('drive', 0)!.z).toBe(0);
		expect(poseAt('drive', lengthOf('drive') - 0.01)!.z).toBeCloseTo(0, 1);
	});

	it('launches a rocket high and lands it again', () => {
		const top = Math.max(...Array.from({ length: 36 }, (_, i) => poseAt('launch', i / 10)!.y));
		expect(top).toBeGreaterThan(10);
		expect(poseAt('launch', lengthOf('launch') - 0.01)!.y).toBeLessThan(0.1);
	});

	it('spins a carousel once round', () => {
		expect(poseAt('spin', lengthOf('spin') - 0.001)!.ry).toBeCloseTo(-Math.PI * 2, 1);
	});
});
