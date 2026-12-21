import type { ObjectInstance } from '#lib/shared/save.ts';
import { remember } from './robots/memory.ts';
import { setObject, type World } from './world.ts';

// Carrot beds. A bed's `state.stage` is all there is to know: empty → sown → watered → ripe → empty.
// Sowing, watering and harvesting are done by hand, by the child's tap or by Tilk. The last step
// needs a night, so a watered bed is ripe the next morning.

export const EMPTY = 0;
export const SOWN = 1; // dry: it is thirsty
export const WATERED = 2;
export const RIPE = 3;

export const stageOf = (bed: ObjectInstance) => Number(bed.state?.stage ?? EMPTY);
const setStage = (world: World, bed: ObjectInstance, stage: number) =>
	setObject(world, bed.id, { ...bed, state: { ...bed.state, stage } });

/** The beds at a stage. */
export const bedsAt = (world: World, stage: number) =>
	[...world.objects.values()].filter((o) => o.defId === 'carrots' && stageOf(o) === stage);

/** Does what the bed needs next. False when all it needs is the night. */
export function tend(world: World, bed: ObjectInstance, withChild: boolean): boolean {
	const stage = stageOf(bed);
	if (stage === WATERED) return false;
	setStage(world, bed, stage === RIPE ? EMPTY : stage + 1);
	if (stage === EMPTY)
		remember(world, 'tilk', {
			kind: 'planted',
			what: 'carrot',
			...(withChild && { with: 'child' })
		});
	return true;
}

/** A night has passed: what was watered is ripe. */
export function grow(world: World) {
	for (const bed of bedsAt(world, WATERED)) setStage(world, bed, RIPE);
}
