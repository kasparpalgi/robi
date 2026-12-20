import type { Size, Vec3 } from '#lib/shared/save.ts';

// The object catalogue: what can be placed, and the space it takes. Only the tree exists so far
// (the island's forests). Task 006 adds the 27 objects with their parts and tap actions.

export interface ObjectDef {
	id: string;
	footprint: Vec3; // whole blocks before rotation: x, height, z
	sizes: readonly Size[];
	colorSlots: number;
}

export const catalog: Record<string, ObjectDef> = {
	tree: { id: 'tree', footprint: [1, 3, 1], sizes: ['S', 'M', 'L'], colorSlots: 1 }
};

/** The def for a catalogue id, or undefined. Own keys only, so "constructor" is not an object. */
export const defOf = (id: string): ObjectDef | undefined =>
	Object.hasOwn(catalog, id) ? catalog[id] : undefined;
