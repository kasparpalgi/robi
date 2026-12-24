import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';
import { SIDE_COLORS, widthOf } from '#lib/sim/course.ts';
import type { Race, Side } from '#lib/sim/race.ts';
import { GOLD } from '#lib/sim/races/chest.ts';
import type { World } from '#lib/sim/world.ts';
import { palette } from './palette.ts';

// What a race (sim/race.ts) needs drawn besides its blocks and objects: the block in a runner's hands,
// and a camera that sees the whole course.

/** The block a runner carries over its head. */
export function carriedBlock(y: number) {
	const block = new Mesh(
		new BoxGeometry(0.5, 0.5, 0.5),
		new MeshStandardMaterial({ roughness: 0.3 })
	);
	block.position.y = y;
	block.castShadow = true;
	block.visible = false;
	return block;
}

/** Gold, or a block in the colour of the lane. */
export const carriedColor = (kind: Race['kind'], lane: number) =>
	palette.blocks[kind === 'chest' ? GOLD : SIDE_COLORS[lane]];

export function showCarried(
	block: ReturnType<typeof carriedBlock>,
	{ race }: World,
	who: Side['who'] | null
) {
	const lane = race?.sides.findIndex((s) => s.who === who && s.has) ?? -1;
	block.visible = lane >= 0;
	if (race && lane >= 0) block.material.color.setHex(carriedColor(race.kind, lane));
}

/** Where the camera looks in a race: it stands still, so that the child can aim. */
export function courseView({ race }: World) {
	if (!race) return null;
	const [x, y, z] = race.at;
	const { game } = race;
	const [width, depth] = [widthOf(game), game.depth];
	const tall = race.kind === 'tower' ? Math.max(...race.sides.map((s) => s.goal)) : 4; // the camera steps back, so that the flag fits in
	const middle = [x + width / 2, y - 1 + tall / 4, z + depth / 2];
	return { at: middle, away: depth + 1 + tall + (width - 9) / 2, inside: depth / 2 + 1 };
}
