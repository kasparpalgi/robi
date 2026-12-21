import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { z } from 'zod';
import { ProviderError, type GenerateRequest, type LlmProvider } from './types.ts';

// Runs the `claude` command line on this machine, so the game's AI is paid by the Claude subscription
// signed in there instead of an API key (doc/plan/04-ai-agents.md › Provider adapter). For the family's
// own server only: a subscription is one person's, so a game that others play over the internet uses the
// `anthropic` provider with an API key.
// No tools, no MCP servers, no settings and no saved session: the model only answers in the schema.

const TIMEOUT_MS = 20_000; // the command line takes a few seconds more than the API

/** Runs `claude` with these arguments and this input, and gives back what it printed. */
export type Run = (args: string[], input: string, timeoutMs: number) => Promise<string>;

const run: Run = (args, input, timeout) =>
	new Promise((resolve, reject) => {
		// Not in the game's folder: its CLAUDE.md is not for the robots. And never with the API key.
		const { ANTHROPIC_API_KEY: _, ...env } = process.env;
		const child = execFile(
			'claude',
			args,
			{ cwd: tmpdir(), timeout, maxBuffer: 1 << 20, env },
			(err, stdout) => (err ? reject(new ProviderError(`claude: ${err.code}`)) : resolve(stdout))
		);
		child.stdin?.on('error', () => {}); // it stopped before it read the input: `err` says why
		child.stdin?.end(input);
	});

/** Is the command line installed on this machine? (Whether it is signed in shows in the first answer.) */
export const hasClaude = (path = process.env.PATH ?? '') =>
	path.split(delimiter).some((dir) => dir && existsSync(join(dir, 'claude')));

const Reply = z.object({
	is_error: z.boolean(),
	structured_output: z.unknown(),
	usage: z.object({
		input_tokens: z.number(),
		cache_read_input_tokens: z.number().default(0),
		cache_creation_input_tokens: z.number().default(0),
		output_tokens: z.number()
	})
});

/** A conversation as one prompt: the command line takes a single message. */
const promptOf = (messages: GenerateRequest<unknown>['messages']) =>
	messages.length === 1
		? messages[0].content
		: messages.map((m) => `${m.role === 'user' ? 'Laps' : 'Robot'}: ${m.content}`).join('\n');

/** The schema without its `$schema` key, which the command line cannot look up. */
function jsonSchema(schema: z.ZodType) {
	const { $schema: _, ...rest } = z.toJSONSchema(schema);
	return rest;
}

export function claudeCodeProvider(exec: Run = run): LlmProvider {
	return {
		id: 'claude-code',
		async generate(req) {
			const args = [
				'-p',
				...['--model', req.model, '--system-prompt', req.system],
				...['--tools', '', '--strict-mcp-config', '--setting-sources', ''],
				...['--effort', 'low', '--no-session-persistence', '--output-format', 'json'],
				...['--json-schema', JSON.stringify(jsonSchema(req.schema))]
			];
			const out = await exec(args, promptOf(req.messages), TIMEOUT_MS);
			let json: unknown;
			try {
				json = JSON.parse(out);
			} catch {
				throw new ProviderError('claude: not JSON');
			}
			const reply = Reply.safeParse(json);
			if (!reply.success) throw new ProviderError('claude: an unknown answer');
			const u = reply.data.usage;
			const usage = {
				input: u.input_tokens + u.cache_creation_input_tokens,
				cachedInput: u.cache_read_input_tokens,
				output: u.output_tokens
			};
			if (reply.data.is_error || reply.data.structured_output === undefined)
				throw new ProviderError('claude: no answer', usage);
			return { data: reply.data.structured_output, usage };
		}
	};
}
