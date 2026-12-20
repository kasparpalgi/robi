import type { ObjectInstance, Rot, Vec3 } from '#lib/shared/save.ts';
import { defOf, type ObjectDef } from '#lib/sim/catalog/index.ts';
import type { Command } from '#lib/sim/commands.ts';
import { fits, objectBox } from '#lib/sim/collide.ts';
import { COLORS, blockAt, isSolid, type World } from '#lib/sim/world.ts';

// What the buttons around an object and the catalogue cards ask for, as sim commands. The rules
// decide whether each is allowed (sim/rules.ts); these only choose where and what to ask.

type Edit = Extract<Command, { t: 'editObject' }>;
const size = (obj: Pick<ObjectInstance, 'defId' | 'rot'>): [number, number] => {
	const [fx, , fz] = defOf(obj.defId)?.footprint ?? [1, 1, 1];
	return obj.rot % 2 ? [fz, fx] : [fx, fz];
};

/** The corner an object's footprint starts at when its middle goes on a cell (the cell the child tapped). */
export function anchor(def: ObjectDef, rot: Rot, cell: Vec3): Vec3 {
	const [w, d] = size({ defId: def.id, rot });
	return [cell[0] - Math.floor(w / 2), cell[1], cell[2] - Math.floor(d / 2)];
}

export const placeCommand = (def: ObjectDef, at: Vec3): Command => ({
	t: 'placeObject',
	def: def.id,
	at,
	rot: 0,
	size: 'M',
	colors: [...def.colors]
});

export const moveCommand = (id: string, at: Vec3): Command => ({
	t: 'editObject',
	id,
	patch: { at }
});

/** A quarter turn, keeping the object's middle where it was if it still fits there. */
export function rotateCommand(world: World, obj: ObjectInstance): Edit {
	const rot = ((obj.rot + 1) % 4) as Rot;
	const [w, d] = size(obj);
	const [nw, nd] = size({ ...obj, rot });
	const centred: Vec3 = [
		obj.at[0] + Math.floor((w - nw) / 2),
		obj.at[1],
		obj.at[2] + Math.floor((d - nd) / 2)
	];
	const at = fits(world, { ...obj, rot, at: centred }) ? centred : obj.at;
	return { t: 'editObject', id: obj.id, patch: { rot, at } };
}

/** The next colour in every slot, all at once. */
export function recolorCommand(obj: ObjectInstance, def: ObjectDef): Edit {
	const colors = def.colors.map((c, i) => ((obj.colors[i] ?? c) + 1) % COLORS);
	return { t: 'editObject', id: obj.id, patch: { colors } };
}

/** The next size (small, medium, large, small…), or null for an object that has only one. */
export function resizeCommand(obj: ObjectInstance, def: ObjectDef): Edit | null {
	if (def.sizes.length < 2) return null;
	const next = def.sizes[(def.sizes.indexOf(obj.size) + 1) % def.sizes.length];
	return { t: 'editObject', id: obj.id, patch: { size: next } };
}

/** The lowest free height at (x, z) with a block under it, looking down from `top`. */
function groundAt(world: World, x: number, z: number, top: number): number | null {
	for (let y = top; y >= 1; y--) if (isSolid(blockAt(world, x, y - 1, z))) return y;
	return null;
}

/** A copy of the object on the nearest free spot beside it, or null if there is none. */
export function copyCommand(world: World, obj: ObjectInstance): Command | null {
	const [w, d] = size(obj);
	const near = [
		[w, 0],
		[-w, 0],
		[0, d],
		[0, -d],
		[w, d],
		[-w, d],
		[w, -d],
		[-w, -d]
	];
	for (const [dx, dz] of near) {
		const [x, z] = [obj.at[0] + dx, obj.at[2] + dz];
		const y = groundAt(world, x + Math.floor(w / 2), z + Math.floor(d / 2), obj.at[1] + 2);
		if (y === null) continue;
		const copy = { ...obj, at: [x, y, z] as Vec3, state: undefined };
		if (fits(world, copy))
			return {
				t: 'placeObject',
				def: obj.defId,
				at: copy.at,
				rot: obj.rot,
				size: obj.size,
				colors: obj.colors
			};
	}
	return null;
}

/** The cell to walk towards to reach an object: its base, where the path ends at the closest it can get. */
export function approach(obj: ObjectInstance): Vec3 {
	const { min, max } = objectBox(obj);
	return [Math.floor((min[0] + max[0]) / 2), min[1], Math.floor((min[2] + max[2]) / 2)];
}
