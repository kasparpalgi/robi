import type { Settings } from '#lib/shared/settings.ts';

// The parent's limits (doc/plan/06-safety.md › The parent area): the AI mode, a daily call cap and a
// monthly budget in USD. Over a limit, the game plays on without AI. The Console's spend limit on the
// key is a second fence the app does not rely on.

const day = (now: Date) => now.toISOString().slice(0, 10);
const month = (now: Date) => now.toISOString().slice(0, 7);

/** Starts a new day's call count and a new month's spend when the date has moved on. */
export function rollOver(ai: Settings['ai'], now: Date) {
	if (ai.calls.date !== day(now)) ai.calls = { date: day(now), count: 0 };
	if (ai.month !== month(now)) [ai.month, ai.spentThisMonthUsd] = [month(now), 0];
}

/** Why the AI may not be asked now, or null when it may. `free`: the money is not counted. */
export function refusal(s: Settings, now: Date, free = false): 'off' | 'budget' | null {
	const ai = structuredClone(s.ai);
	rollOver(ai, now);
	if (ai.mode === 'off' || (ai.mode === 'with-parent' && ai.hereUntil < now.getTime()))
		return 'off';
	if (ai.calls.count >= ai.dailyCalls || (!free && ai.spentThisMonthUsd >= ai.monthlyBudgetUsd))
		return 'budget';
	return null;
}

/** Counts one call and what it cost. */
export function charge(s: Settings, costUsd: number, now: Date) {
	rollOver(s.ai, now);
	s.ai.calls.count++;
	s.ai.spentThisMonthUsd += costUsd;
}
