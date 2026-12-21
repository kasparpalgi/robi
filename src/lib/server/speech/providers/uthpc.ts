import { postAudio } from './openai.ts';
import { timed, type SttProvider } from './types.ts';

// The University of Tartu's HPC: TalTech's Whisper for Estonian behind OpenAI's API. The same model can run
// at home (its weights are open), so the address can be changed: then no recording leaves the house.
// https://docs.hpc.ut.ee/public/services/LLM_Inference/inference/

export const UTHPC_URL = 'https://llm.hpc.ut.ee/v1';

export const uthpc = (key: string | undefined, baseUrl = UTHPC_URL): SttProvider => ({
	id: 'uthpc',
	usdPerSecond: baseUrl === UTHPC_URL ? 0.00012 : 0, // €0.0001
	transcribe: (audio, lang) =>
		timed(() =>
			postAudio(baseUrl, key, audio, [
				['model', 'whisper-large-v3-turbo-et'],
				['language', lang]
			])
		)
});
