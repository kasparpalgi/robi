import { describe, expect, it } from 'vitest';
import { aiStateOf } from '#lib/shared/ai-state.ts';
import { flatWorld } from '../testing.ts';
import { TICK_SECONDS, step } from '../tick.ts';
import { DAWN, TICKS_PER_DAY, TICKS_PER_HOUR, dayOf, drainEvents } from '../world.ts';
import { MAX_FACTS, memoryLines, recall, remember } from './memory.ts';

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

	it('becomes short Estonian lines for a prompt, newest first, of what was done together', () => {
		const w = flatWorld();
		remember(w, 'kopp', { kind: 'built', what: 'tower', with: 'child' });
		w.time += 2 * TICKS_PER_DAY;
		remember(w, 'kopp', { kind: 'built', what: 'path' }); // by itself: not a memory to share
		remember(w, 'kopp', { kind: 'built', what: 'treehouse', near: 'lake', with: 'child' });
		w.time += TICKS_PER_DAY;
		remember(w, 'kopp', { kind: 'helped', what: 'tilk', with: 'child' });
		expect(memoryLines(w.ai, dayOf(w), 'kopp')).toEqual([
			'Täna aitasime koos.',
			'Eile ehitasime koos järve äärde puumaja.',
			'1. päeval ehitasime koos torni.'
		]);
		expect(memoryLines(w.ai, dayOf(w), 'kopp', 1)).toHaveLength(1);
		expect(memoryLines(w.ai, dayOf(w), 'tilk')).toEqual([]);
	});
});
