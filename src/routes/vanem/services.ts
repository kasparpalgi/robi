import type { SttId } from '#lib/server/speech/providers/types.ts';

// The speech-to-text services, in the parent's words.
export const SERVICES: Record<SttId, { name: string; how: string }> = {
	azure: {
		name: 'Azure Speech',
		how: '5 tundi kuus tasuta. portal.azure.com → Speech service → hinnaklass F0 → Keys and Endpoint.'
	},
	openai: {
		name: 'OpenAI',
		how: 'umbes 0,5 senti minut. platform.openai.com → API keys.'
	},
	uthpc: {
		name: 'Tartu Ülikool (UT HPC)',
		how: 'umbes 0,6 senti minut, eesti keelele õpetatud. minu.etais.ee → LLM inference. Vaja on ETAIS-i ligipääsu.'
	}
};
