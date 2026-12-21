import type { ModelRef } from '#lib/shared/settings.ts';
import type { Usage } from './providers/types.ts';

// What a call cost, in USD. Prices come from the settings. An older settings file stored 0 for the
// Claude models (before task 014), so a Claude model priced at 0 takes the list price below, or
// Opus's if it is not listed, so the budget can never be spent for free by mistake. A local
// openai-compatible model priced at 0 is free.

const LIST: Record<string, [inPerMTok: number, outPerMTok: number]> = {
	'claude-sonnet-5-5': [2, 10],
	'claude-haiku-5-5': [0.1, 0.5],
	'claude-opus-5-5': [4, 20]
};

export function priceOf(
	ref: ModelRef
): Pick<ModelRef, 'inPerMTok' | 'outPerMTok' | 'cachedPerMTok'> {
	if (ref.provider === 'openai-compatible' || ref.inPerMTok > 0 || ref.outPerMTok > 0) return ref;
	const [inPerMTok, outPerMTok] = LIST[ref.model] ?? LIST['claude-opus-5-5'];
	return { inPerMTok, outPerMTok, cachedPerMTok: inPerMTok / 10 };
}

/** In USD. `ref.provider` is who really answered: the subscription costs nothing more. */
export function costOf(ref: ModelRef, u: Usage): number {
	if (ref.provider === 'claude-code') return 0;
	const p = priceOf(ref);
	return (u.input * p.inPerMTok + u.cachedInput * p.cachedPerMTok + u.output * p.outPerMTok) / 1e6;
}
