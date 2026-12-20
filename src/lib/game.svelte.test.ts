import { describe, expect, it } from 'vitest';
import { syncView, view } from './game.svelte.ts';
import { emptyWorld } from './sim/world.ts';

describe('syncView', () => {
	it('copies the clock in whole game minutes, and only when it changes', () => {
		const w = emptyWorld(1);
		syncView(w);
		const clock = view.clock;
		expect(clock).toEqual({ day: 1, minute: 480 });
		w.time += 5; // 0.6 game minutes
		syncView(w);
		expect(view.clock).toBe(clock);
		w.time += 5;
		syncView(w);
		expect(view.clock).toEqual({ day: 1, minute: 481 });
	});
});
