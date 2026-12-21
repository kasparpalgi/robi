import { TIMEOUT_MS, timed, type SttProvider } from './types.ts';

// OpenAI's `/audio/transcriptions`: OpenAI itself, and any server that speaks the same API, such as UT HPC
// (uthpc.ts). https://developers.openai.com/api/docs/guides/speech-to-text

/** Sends the recording as a form and returns the text. */
export async function postAudio(
	baseUrl: string,
	key: string | undefined,
	audio: Blob,
	fields: [string, string][]
): Promise<string> {
	const form = new FormData();
	form.append('file', audio, 'wish.wav');
	for (const [name, value] of fields) form.append(name, value);
	const res = await fetch(`${baseUrl.replace(/\/$/, '')}/audio/transcriptions`, {
		method: 'POST',
		headers: key ? { authorization: `Bearer ${key}` } : {},
		body: form,
		signal: AbortSignal.timeout(TIMEOUT_MS)
	});
	if (!res.ok) throw new Error(`answered ${res.status}`);
	return ((await res.json()) as { text?: string }).text ?? '';
}

/** `keywords`: the words of the game, which the model then hears more easily. */
export const openai = (key: string, keywords: readonly string[]): SttProvider => ({
	id: 'openai',
	usdPerSecond: 0.0045 / 60, // gpt-transcribe, 21 Dec 2026
	transcribe: (audio, lang) =>
		timed(() =>
			postAudio('https://api.openai.com/v1', key, audio, [
				['model', 'gpt-transcribe'],
				['languages[]', lang],
				...keywords.map((k): [string, string] => ['keywords[]', k])
			])
		)
});
