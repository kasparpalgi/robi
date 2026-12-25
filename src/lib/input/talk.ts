// From the child's recording to an answer: speech recognition, then `ask` (wish.ts). After two misses in
// a row the picture builder opens instead.

export interface Talk {
	/** Answers the words. Gives back a line when nobody understood them. */
	ask(text: string): Promise<string | null>;
	say(line: string): void;
	pictures(): void; // open the builder with nothing chosen
	fetch: typeof fetch;
}

/** A recording → its words, "" when there were none. */
export async function transcribe(wav: Blob, fetch: Talk['fetch']): Promise<string> {
	const res = await fetch('/api/stt', {
		method: 'POST',
		body: wav,
		headers: { 'content-type': 'audio/wav' },
		signal: AbortSignal.timeout(30_000)
	});
	if (!res.ok) throw new Error(`/api/stt: ${res.status}`);
	return ((await res.json()) as { text: string }).text;
}

export function createTalk({ ask, say, pictures, fetch }: Talk) {
	let misses = 0;

	function miss(line: string) {
		if (++misses < 2) return say(line);
		misses = 0;
		say('kopp.usePictures');
		pictures();
	}

	return async function heard(wav: Blob | null) {
		if (!wav) return say('kopp.holdToTalk');
		let text: string;
		try {
			text = await transcribe(wav, fetch);
		} catch {
			return miss('kopp.failed');
		}
		if (!text || (await ask(text))) return miss('kopp.notUnderstood');
		misses = 0;
	};
}
