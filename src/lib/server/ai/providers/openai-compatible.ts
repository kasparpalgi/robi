import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { ProviderError, TIMEOUT_MS, parseReply, type LlmProvider } from './types.ts';

// Any server with OpenAI's chat completions API: OpenAI itself, Ollama, UT HPC… Plain `fetch`, with
// `response_format: json_schema`. The schema is the one sent to Claude: every field required and no
// extra keys, which is also what OpenAI's strict mode asks for.

interface Reply {
	choices?: { message?: { content?: string | null }; finish_reason?: string }[];
	usage?: {
		prompt_tokens?: number;
		completion_tokens?: number;
		prompt_tokens_details?: { cached_tokens?: number };
	};
}

export function openAiCompatibleProvider(baseUrl: string, apiKey?: string): LlmProvider {
	return {
		id: 'openai-compatible',
		async generate({ model, system, messages, schema, maxTokens }) {
			const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
				method: 'POST',
				headers: {
					'content-type': 'application/json',
					...(apiKey ? { authorization: `Bearer ${apiKey}` } : {})
				},
				body: JSON.stringify({
					model,
					max_tokens: maxTokens,
					messages: [{ role: 'system', content: system }, ...messages],
					response_format: {
						type: 'json_schema',
						json_schema: { name: 'answer', strict: true, schema: zodOutputFormat(schema).schema }
					}
				}),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (!res.ok) throw new ProviderError(`answered ${res.status}`);
			const body = (await res.json()) as Reply;
			const cached = body.usage?.prompt_tokens_details?.cached_tokens ?? 0;
			const usage = {
				input: (body.usage?.prompt_tokens ?? 0) - cached,
				cachedInput: cached,
				output: body.usage?.completion_tokens ?? 0
			};
			const choice = body.choices?.[0];
			if (choice?.finish_reason !== 'stop')
				throw new ProviderError(`stopped: ${choice?.finish_reason}`, usage);
			return parseReply(choice.message?.content ?? '', usage);
		}
	};
}
