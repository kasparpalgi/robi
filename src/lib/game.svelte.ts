import { clockOf } from '#lib/sim/tick.ts';
import type { World } from '#lib/sim/world.ts';

// The few values the HUD shows, as $state copies. Never the world itself: the simulation runs
// outside Svelte, 20 times a second (doc/plan/03-architecture.md › The shape of it).

export type Tool = 'walk' | 'build' | 'erase' | 'object';

export const view = $state({
	tool: 'walk' as Tool,
	color: 0, // colour index 0..11
	material: 0, // 0..3: wood, stone, glass, candy
	menu: false, // the build palette is open
	clock: { day: 1, minute: 8 * 60 } // whole game minutes
});

/** Runs every frame. Copies only when a value changes, so Svelte has little to do. */
export function syncView(world: World) {
	const { day, minute } = clockOf(world.time);
	const m = Math.floor(minute);
	if (m !== view.clock.minute || day !== view.clock.day) view.clock = { day, minute: m };
}
