import { Box3, Mesh, type BufferGeometry } from 'three';
import { expect, it } from 'vitest';
import { avatarBody } from './avatarBody.ts';

const colorsOf = ({ geometry }: Mesh<BufferGeometry>) => {
	const colors = geometry.getAttribute('color');
	const at = (i: number) => [colors.getX(i), colors.getY(i), colors.getZ(i)].join();
	return new Set(Array.from({ length: colors.count }, (_, i) => at(i))).size;
};

it('dresses all 6 looks in all 8 colours, with a backpack and a tail behind', () => {
	for (let look = 0; look < 6; look++)
		for (let color = 0; color < 8; color++) {
			const { group, body, feet, tail, bag } = avatarBody(look, color);
			const [figure] = body.children as Mesh<BufferGeometry>[];
			expect(colorsOf(figure)).toBeGreaterThan(4); // the skin, a shirt with a stripe, trousers and eyes
			expect(feet.length).toBe(2);
			for (const behind of [tail, bag]) {
				const { min } = new Box3().setFromObject(behind);
				expect(min.z).toBeLessThan(-0.28); // out of its back
			}
			const { min, max } = new Box3().setFromObject(group);
			expect(min.y).toBeGreaterThan(-0.05);
			expect(max.y).toBeLessThan(2);
		}
});
