import { et } from '#lib/i18n/et.ts';
import type { Settings } from '#lib/shared/settings.ts';
import { secondsOf } from '#lib/shared/wav.ts';
import { checkInput } from '../ai/safety.ts';
import { env } from '../env.ts';
import { aiLog, type AiLog } from '../store/log.ts';
import { settingsStore } from '../store/settings.ts';
import { azure } from './providers/azure.ts';
import { openai } from './providers/openai.ts';
import type { SttId, SttProvider } from './providers/types.ts';
import { uthpc } from './providers/uthpc.ts';

// The child's speech → text, with the provider the parent chose. The recording is only passed on: it is
// never written to the disk or the log. The text is, so that the parent can read it.

export const PER_MINUTE = 20;
export const PER_DAY = 400; // under an hour of speech: at most about $1 even if something goes wrong

type Env = Record<string, string | undefined>;

/** The words of the command builder: a hint for the providers that take one. */
const KEYWORDS = [et.robots, et.jobs, et.things, et.places].flatMap((words) =>
	Object.values(words)
);

/** What each provider needs in `.env`; the parent area shows it. */
export const KEYS: Record<SttId, string[]> = {
	azure: ['AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION'],
	openai: ['OPENAI_API_KEY'],
	uthpc: ['UTHPC_API_KEY']
};

/** The provider, or null when the server lacks its key. */
export function providerOf(id: Settings['voice']['sttProvider'], from: Env = env) {
	const { AZURE_SPEECH_KEY, AZURE_SPEECH_REGION, OPENAI_API_KEY, UTHPC_API_KEY, UTHPC_BASE_URL } =
		from;
	if (id === 'azure' && AZURE_SPEECH_KEY && AZURE_SPEECH_REGION)
		return azure(AZURE_SPEECH_KEY, AZURE_SPEECH_REGION);
	if (id === 'openai' && OPENAI_API_KEY) return openai(OPENAI_API_KEY, KEYWORDS);
	if (id === 'uthpc' && (UTHPC_API_KEY || UTHPC_BASE_URL))
		return uthpc(UTHPC_API_KEY, UTHPC_BASE_URL);
	return null;
}

/** Every provider that has its key. */
export const configured = (from: Env = env): SttProvider[] =>
	(Object.keys(KEYS) as SttId[]).flatMap((id) => providerOf(id, from) ?? []);

/** Whether the game may show 🎤: the parent has turned it on, and the server can do it. */
export const canHear = ({ voice }: Settings) => voice.stt && providerOf(voice.sttProvider) !== null;

export type Heard = { text: string } | { error: 'off' | 'bad' | 'many' | 'failed' };

export interface SttDeps {
	settings: { load(): Promise<Settings> };
	log: Pick<AiLog, 'append'>;
	provider?: typeof providerOf;
	now?: () => number;
}

export function createStt({ settings, log, provider = providerOf, now = Date.now }: SttDeps) {
	let recent: number[] = []; // when the recordings of the last day came

	return async function hear(bytes: Uint8Array<ArrayBuffer>): Promise<Heard> {
		const { voice } = await settings.load();
		const stt = voice.stt ? provider(voice.sttProvider) : null;
		if (!stt) return { error: 'off' };
		const seconds = secondsOf(bytes);
		if (seconds === null) return { error: 'bad' };
		recent = recent.filter((t) => t > now() - 86_400_000);
		if (recent.length >= PER_DAY || recent.filter((t) => t > now() - 60_000).length >= PER_MINUTE)
			return { error: 'many' };
		recent.push(now());
		try {
			const { text, ms } = await stt.transcribe(new Blob([bytes], { type: 'audio/wav' }), 'et');
			await log.append({
				kind: 'stt',
				input: checkInput(text).text,
				model: stt.id,
				usage: { input: 0, cachedInput: 0, output: 0 },
				costUsd: seconds * stt.usdPerSecond,
				ms
			});
			return { text };
		} catch (e) {
			console.error(`stt (${stt.id}):`, (e as Error).message);
			return { error: 'failed' };
		}
	};
}

export const stt = createStt({ settings: settingsStore, log: aiLog });
