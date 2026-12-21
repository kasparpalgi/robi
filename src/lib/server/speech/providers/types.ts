import type { Settings } from '#lib/shared/settings.ts';

export type SttId = Exclude<Settings['voice']['sttProvider'], 'none'>;

/** A speech-to-text service. It throws when it cannot answer; silence is an empty text. */
export interface SttProvider {
	id: SttId;
	usdPerSecond: number; // list price, for the AI log
	transcribe(audio: Blob, lang: 'et'): Promise<{ text: string; ms: number }>;
}

export const TIMEOUT_MS = 15_000;

/** Runs a request and times it. */
export async function timed(ask: () => Promise<string>) {
	const start = performance.now();
	const text = (await ask()).trim();
	return { text, ms: Math.round(performance.now() - start) };
}
