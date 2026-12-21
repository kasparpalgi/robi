import { TIMEOUT_MS, timed, type SttProvider } from './types.ts';

// Azure Speech, the REST API for short audio (up to 60 s):
// https://learn.microsoft.com/azure/ai-services/speech-service/rest-speech-to-text-short

const PATH = 'speech/recognition/conversation/cognitiveservices/v1';

export const azure = (key: string, region: string): SttProvider => ({
	id: 'azure',
	usdPerSecond: 1 / 3600, // $1 an hour; the free F0 tier has 5 hours a month
	transcribe: (audio, lang) =>
		timed(async () => {
			const query = new URLSearchParams({ language: `${lang}-EE`, format: 'simple' });
			const res = await fetch(`https://${region}.stt.speech.microsoft.com/${PATH}?${query}`, {
				method: 'POST',
				headers: {
					'ocp-apim-subscription-key': key,
					'content-type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
					accept: 'application/json'
				},
				body: audio,
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (!res.ok) throw new Error(`Azure answered ${res.status}`);
			const body = (await res.json()) as { RecognitionStatus?: string; DisplayText?: string };
			// NoMatch and InitialSilenceTimeout: it heard nothing it could write down.
			if (body.RecognitionStatus === 'Error') throw new Error('Azure could not recognise it');
			return body.DisplayText ?? '';
		})
});
