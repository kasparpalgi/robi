import { describe, expect, it } from 'vitest';
import { aiStateOf } from '#lib/shared/ai-state.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { DAWN, TICKS_PER_DAY, TICKS_PER_HOUR, drainEvents } from '../world.ts';
import { MAX_FACTS, recall, remember } from './memory.ts';

describe('memory', () => {
	it('keeps 30 facts a robot, and counts the older ones as favourites', () => {
		const w = flatWorld();
		for (let i = 0; i < MAX_FACTS + 5; i++)
			remember(w, 'kopp', { kind: 'built', what: i < 3 ? 'tower' : 'house', with: 'child' });
		expect(w.ai.memory.kopp).toHaveLength(MAX_FACTS);
		expect(w.ai.favourites).toEqual({ tower: 3, house: 2 });
		expect(aiStateOf(JSON.parse(JSON.stringify(w.ai)))).toEqual(w.ai);
	});

	it('speaks the next morning of what was done together, and only then', () => {
		const w = flatWorld();
		w.living = true;
		remember(w, 'kopp', { kind: 'built', what: 'path' }); // by itself
		remember(w, 'piilu', { kind: 'found', what: 'rocket', with: 'child' });
		remember(w, 'kopp', { kind: 'built', what: 'tower', with: 'child' });
		expect(recall(w)).toBeNull();
		w.time = TICKS_PER_DAY + DAWN * TICKS_PER_HOUR - 1;
		step(w, TICK_SECONDS);
		expect(drainEvents(w)).toContainEqual({ t: 'robotSays', robot: 'kopp', line: 'kopp.memTower' });
		w.time += TICKS_PER_DAY - 1;
		w.chatAt = -Infinity;
		step(w, TICK_SECONDS);
		const said = drainEvents(w).flatMap((e) => (e.t === 'robotSays' ? [e.line] : []));
		expect(said).toEqual([expect.stringMatching(/\.morning$/)]);
	});
});
