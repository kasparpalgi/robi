import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { ProviderError, TIMEOUT_MS, parseReply, type LlmProvider } from './types.ts';

// Claude, with structured outputs: the answer must follow the zod schema's JSON schema. The system
// prompt is the same for every call, so it is cached. `create`, not `parse`, so an answer that fails
// the schema still reports its usage, and the gateway counts what it cost.
// A refusal is not sent on to another model: the robot says its fixed "I can't" line instead.

export function anthropicProvider(apiKey: string): LlmProvider {
	// The gateway retries once itself, so the SDK does not.
	const client = new Anthropic({ apiKey, maxRetries: 0, timeout: TIMEOUT_MS });
	return {
		id: 'anthropic',
		async generate({ model, system, messages, schema, maxTokens }) {
			const res = await client.messages.create({
				model,
				max_tokens: maxTokens,
				system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
				messages,
				output_config: { effort: 'low', format: zodOutputFormat(schema) }
			});
			const u = res.usage;
			const usage = {
				input: u.input_tokens + (u.cache_creation_input_tokens ?? 0),
				cachedInput: u.cache_read_input_tokens ?? 0,
				output: u.output_tokens
			};
			if (res.stop_reason !== 'end_turn')
				throw new ProviderError(`stopped: ${res.stop_reason}`, usage);
			return parseReply(
				res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join(''),
				usage
			);
		}
	};
}
