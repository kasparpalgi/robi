import { Box3, Mesh } from 'three';
import { expect, test } from 'vitest';
import { FriendKind } from '#lib/shared/save.ts';
import { friendBody } from './friends.ts';

test('every friend is one mesh, stands on the ground and is about a block high', () => {
	for (const kind of FriendKind.options) {
		const body = friendBody(kind);
		const meshes: Mesh[] = [];
		body.traverse((o) => void (o instanceof Mesh && meshes.push(o)));
		expect(meshes, kind).toHaveLength(1);
		const { min, max } = new Box3().setFromObject(body);
		expect(Math.abs(min.y), kind).toBeLessThan(0.1);
		expect(max.y, kind).toBeGreaterThan(0.9);
		expect(max.y, kind).toBeLessThan(1.7);
	}
});
