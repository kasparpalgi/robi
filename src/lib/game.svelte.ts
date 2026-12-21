import type { Robot } from '#lib/i18n/bank.ts';
import type { Category } from '#lib/sim/catalog/index.ts';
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
	catalog: false, // the picture catalogue is open
	category: 'loodus' as Category, // its open tab
	defId: null as string | null, // the object the next tap on the ground places (tool 'object')
	selected: null as string | null, // the object with the ring of buttons around it
	moving: false, // the next tap on the ground moves the selected object there
	ring: null as { x: number; y: number } | null, // where the selected object is on the screen
	resizable: false, // the selected object has more than one size
	shake: 0, // counts refusals, so the ring can shake
	saving: false, // the world is being saved to the server
	speech: null as { who: Robot; text: string; icons: string } | null, // what a robot is saying
	locked: [] as string[], // objects still in a treasure chest
	thumbs: {} as Record<string, string>, // a picture of each object, once drawn
	clock: { day: 1, minute: 8 * 60 } // whole game minutes
});

/** Runs every frame. Copies only when a value changes, so Svelte has little to do. */
export function syncView(world: World) {
	const { day, minute } = clockOf(world.time);
	const m = Math.floor(minute);
	const locked = world.treasures.flatMap((t) => (t.found ? [] : [t.id]));
	if (locked.join() !== view.locked.join()) view.locked = locked;
	if (m !== view.clock.minute || day !== view.clock.day) view.clock = { day, minute: m };
}
