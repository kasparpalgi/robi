import { myPlayer } from '#lib/me.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import { buildingBlock, inBounds, type World } from '#lib/sim/world.ts';
import type { Hit } from '#lib/render/picking.ts';
import type { Command } from '#lib/sim/commands.ts';

/** How far from the avatar a block can be placed or removed, in blocks. */
export const REACH = 8;

/** The cell a build tap works on: the empty cell beside the face that was hit, or the block itself to erase. */
export function targetCell(hit: Hit, erase: boolean): Vec3 | null {
	const cell = erase ? hit.block : (hit.block.map((v, i) => v + hit.normal[i]) as unknown as Vec3);
	if (!inBounds(cell) || (erase && cell[1] < 1)) return null; // the bottom layer stays
	return cell;
}

export function inReach(world: World, cell: Vec3) {
	const [x, y, z] = myPlayer(world).pos;
	return Math.hypot(cell[0] + 0.5 - x, cell[1] + 0.5 - (y + 0.9), cell[2] + 0.5 - z) <= REACH;
}

export const buildCommand = (
	cell: Vec3,
	erase: boolean,
	color: number,
	material: number
): Command =>
	erase
		? { t: 'removeBlock', at: cell }
		: { t: 'placeBlock', at: cell, block: buildingBlock(color, material) };
