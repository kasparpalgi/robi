import { describe, expect, it } from 'vitest';
import { Settings } from '#lib/shared/settings.ts';
import { charge, refusal } from './budget.ts';
import { costOf } from './prices.ts';

const at = new Date('2026-12-21T12:00:00Z');
const on = (ai: object) => Settings.parse({ ai: { mode: 'solo', ...ai } });

describe('the budget', () => {
	it('is off unless the parent turned AI on, or is here in "with a parent" mode', () => {
		expect(refusal(Settings.parse({}), at)).toBe('off');
		expect(refusal(on({ mode: 'with-parent' }), at)).toBe('off');
		expect(refusal(on({ mode: 'with-parent', hereUntil: at.getTime() + 1 }), at)).toBeNull();
		expect(refusal(on({}), at)).toBeNull();
	});

	it('stops at the daily call cap and the monthly budget', () => {
		const s = on({ dailyCalls: 2, monthlyBudgetUsd: 0.01 });
		charge(s, 0.001, at);
		expect(refusal(s, at)).toBeNull();
		charge(s, 0.001, at);
		expect(refusal(s, at)).toBe('budget');
		expect(refusal(s, new Date('2026-12-22T08:00:00Z'))).toBeNull(); // a new day
		charge(s, 0.02, at);
		expect(refusal(s, new Date('2026-12-30T08:00:00Z'))).toBe('budget');
		expect(refusal(s, new Date('2027-01-01T08:00:00Z'))).toBeNull(); // a new month
		expect(refusal(on({ monthlyBudgetUsd: 0 }), at)).toBe('budget');
	});

	it('prices a call, also when an older settings file stored 0', () => {
		const usage = { input: 1_000_000, cachedInput: 1_000_000, output: 100_000 };
		const free = Settings.parse({}).ai.planner; // the subscription
		expect(costOf(free, usage)).toBe(0);
		const sonnet = { ...free, provider: 'anthropic' as const };
		expect(costOf(sonnet, usage)).toBeCloseTo(2 + 0.2 + 1);
		expect(costOf({ ...sonnet, inPerMTok: 0, outPerMTok: 0, cachedPerMTok: 0 }, usage)).toBeCloseTo(
			3.2
		);
		const local = {
			...sonnet,
			provider: 'openai-compatible' as const,
			inPerMTok: 0,
			outPerMTok: 0,
			cachedPerMTok: 0
		};
		expect(costOf(local, usage)).toBe(0);
	});
});
