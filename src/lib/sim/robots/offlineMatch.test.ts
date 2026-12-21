import { describe, expect, it } from 'vitest';
import { Plan } from '#lib/shared/plan.ts';
import { offlineMatch } from './offlineMatch.ts';

describe('the offline matcher', () => {
	it('understands the treehouse wish word for word', () => {
		const m = offlineMatch('Ehita mulle suur puumaja, kus on bassein ja kolm liumäge')!;
		expect(m.exact).toBe(true);
		expect(m.plan.build.parts.map((p) => [p.template, p.params])).toEqual([
			['treehouse', [{ name: 'size', value: 'L' }]],
			['pool', []]
		]);
		expect(m.plan.objects).toEqual([{ def: 'slide', count: 3 }]);
		expect(Plan.safeParse(m.plan).success).toBe(true);
		expect(m.line).toBe('kopp.ok1');
	});

	it('repeats a counted structure and leaves room between parts', () => {
		const m = offlineMatch('kaks torni')!;
		expect(m.plan.build.parts.map((p) => [p.template, p.x])).toEqual([
			['tower', 0],
			['tower', 14]
		]);
	});

	it('gives plants to Tilk', () => {
		const m = offlineMatch('istuta 5 lille')!;
		expect([m.plan.robot, m.plan.intent, m.plan.objects]).toEqual([
			'tilk',
			'plant',
			[{ def: 'flower', count: 5 }]
		]);
	});

	it('is not exact when a word is unknown, and null when nothing is known', () => {
		expect(offlineMatch('ehita lendav auto')!.exact).toBe(false);
		expect(offlineMatch('räägi mulle lugu')).toBeNull();
	});
});
