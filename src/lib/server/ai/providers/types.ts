import type { z } from 'zod';

// One interface for every model provider (doc/plan/04-ai-agents.md › Provider adapter), so a new
// provider is a new file here and the game logic does not change.

export interface Usage {
	input: number; // fresh input tokens, cache writes included
	cachedInput: number; // read from the prompt cache
	output: number;
}

export interface GenerateRequest<T> {
	model: string;
	system: string; // the same for every call, so it is cached
	messages: { role: 'user' | 'assistant'; content: string }[];
	schema: z.ZodType<T>;
	maxTokens: number;
}

export interface LlmProvider {
	id: 'anthropic' | 'openai-compatible' | 'claude-code';
	/** The answer as parsed JSON, not yet checked against the schema: the gateway does that. Throws on any failure. */
	generate<T>(req: GenerateRequest<T>): Promise<{ data: unknown; usage: Usage }>;
}

export const TIMEOUT_MS = 12_000;

/** A failed call. `usage` is set when the model answered (wrongly), because that still costs money. */
export class ProviderError extends Error {
	readonly usage?: Usage;
	constructor(message: string, usage?: Usage) {
		super(message);
		this.usage = usage;
	}
}

/** The JSON in a reply's text. */
export function parseReply(text: string, usage: Usage) {
	try {
		return { data: JSON.parse(text) as unknown, usage };
	} catch {
		throw new ProviderError('not JSON', usage);
	}
}
