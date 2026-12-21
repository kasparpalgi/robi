import { z } from 'zod';
import type { ObjectInstance, Vec3 } from '#lib/shared/save.ts';
import { COLORS, MATERIALS, buildingBlock } from '../world.ts';

// A blueprint is a structure with parameters: a house, a tower, a bridge… (doc/plan/05-data-models.md).
// `generate` gives blocks and objects from the corner (0, 0, 0), which sits on the ground.

export type Piece = Omit<ObjectInstance, 'id'>;
export interface Output {
	blocks: [Vec3, number][];
	objects: Piece[];
}
export interface Blueprint {
	id: string; // also its name's voice id: `things.<id>`
	params: z.ZodObject; // every field has a default, so `{}` is a fine build
	generate(p: Record<string, unknown>): Output; // with params already parsed
}

export const define = <S extends Record<string, z.ZodType>>(
	id: string,
	params: S,
	generate: (p: z.output<z.ZodObject<S>>) => Output
): Blueprint => ({ id, params: z.object(params), generate: generate as Blueprint['generate'] });

/** A whole-number parameter from `min` to `max`. */
export const range = (min: number, max: number, def: number) =>
	z.int().min(min).max(max).default(def);
export const color = (def: number) => range(0, COLORS - 1, def);
export const material = (def: number) => range(0, MATERIALS.length - 1, def);
export const dir = () => z.enum(['x', 'z']).default('x');
export const size = () => z.enum(['S', 'M', 'L']).default('M');
export const WOOD = 0;
export const STONE = 1;
export const GLASS = 2;
export const CANDY = 3;

/** Collects blocks (a later one replaces an earlier one in the same cell) and objects. */
export function shape() {
	const cells = new Map<string, [Vec3, number]>();
	const objects: Piece[] = [];
	const s = {
		put(x: number, y: number, z: number, block: number) {
			cells.set(`${x},${y},${z}`, [[x, y, z], block]);
		},
		clear(x: number, y: number, z: number) {
			cells.delete(`${x},${y},${z}`);
		},
		/** Every cell of the box from one corner to the other, both included. `rim`: only its sides. */
		fill(
			x0: number,
			y0: number,
			z0: number,
			x1: number,
			y1: number,
			z1: number,
			b: number,
			rim = false
		) {
			for (let y = y0; y <= y1; y++)
				for (let z = z0; z <= z1; z++)
					for (let x = x0; x <= x1; x++)
						if (!rim || x === x0 || x === x1 || z === z0 || z === z1) s.put(x, y, z, b);
		},
		object(defId: string, at: Vec3, colors: number[] = [], rot: 0 | 1 | 2 | 3 = 0) {
			objects.push({ defId, at, rot, size: 'M', colors });
		},
		done: (): Output => ({ blocks: [...cells.values()], objects })
	};
	return s;
}

export { buildingBlock };
