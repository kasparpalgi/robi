import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';
import { DEPTH, SIDE_COLORS, WIDTH } from '#lib/sim/course.ts';
import type { Side } from '#lib/sim/race.ts';
import type { World } from '#lib/sim/world.ts';
import { palette } from './palette.ts';

// What a race (sim/race.ts) needs drawn besides its blocks: the block in a runner's hands, and a
// camera that sees the whole course.

/** The block a runner carries over its head, in the colour of its lane. */
export function carriedBlock(lane: number, y: number): Mesh {
	const color = palette.blocks[SIDE_COLORS[lane]];
	const block = new Mesh(
		new BoxGeometry(0.5, 0.5, 0.5),
		new MeshStandardMaterial({ color, roughness: 0.3 })
	);
	block.position.y = y;
	block.castShadow = true;
	block.visible = false;
	return block;
}

export const carries = (world: World, who: Side['who']): boolean =>
	world.race?.sides.some((s) => s.who === who && s.has) ?? false;

/** Where the camera looks in a race: it stands still, so that the child can aim. */
export function courseView({ race }: World) {
	if (!race) return null;
	const [x, y, z] = race.at;
	const { height } = race; // of the towers: the camera steps back, so that the flag fits in
	const middle = [x + WIDTH / 2, y - 1 + height / 4, z + DEPTH / 2];
	return { at: middle, away: 13 + height, inside: DEPTH / 2 + 1 };
}
