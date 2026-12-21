import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { z } from 'zod';

// An LLM provider that runs the `claude` command line on this machine, so the game's AI is paid by
// the Claude subscription signed in there instead of an API key (doc/plan/04-ai-agents.md ›
// Provider adapter). For the family's own server only: a subscription is one person's, so a game
// that others play over the internet uses the `anthropic` provider with an API key.
// No tools, no MCP servers, no settings and no saved session: the model only answers in the schema.

export interface GenerateRequest<T> {
	model: string; // an alias like "haiku" or "sonnet", or a full model id
	system: string;
	messages: { role: 'user' | 'assistant'; content: string }[];
	schema: z.ZodType<T>;
	maxTokens: number; // the command line has no such option: the schema keeps answers short
}
export interface Generated<T> {
	data: T;
	usage: { input: number; cachedInput: number; output: number };
}

/** Runs `claude` with these arguments and this input, and gives back what it printed. */
export type Run = (args: string[], input: string, timeoutMs: number) => Promise<string>;

const run: Run = (args, input, timeout) =>
	new Promise((resolve, reject) => {
		const child = execFile(
			'claude',
			args,
			{ cwd: tmpdir(), timeout, maxBuffer: 1 << 20 }, // not the game's folder: no CLAUDE.md
			(err, stdout) => (err ? reject(err) : resolve(stdout))
		);
		child.stdin?.end(input);
	});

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

export function claudeCode(timeoutMs = 15_000, exec: Run = run) {
	return {
		id: 'claude-code',
		async generate<T>(req: GenerateRequest<T>): Promise<Generated<T>> {
			const args = [
				'-p',
				...['--model', req.model, '--system-prompt', req.system],
				...['--tools', '', '--strict-mcp-config', '--setting-sources', ''],
				...['--no-session-persistence', '--output-format', 'json'],
				...['--json-schema', JSON.stringify(jsonSchema(req.schema))]
			];
			const reply = Reply.parse(JSON.parse(await exec(args, promptOf(req.messages), timeoutMs)));
			if (reply.is_error) throw new Error('claude: no answer');
			const u = reply.usage;
			return {
				data: req.schema.parse(reply.structured_output),
				usage: {
					input: u.input_tokens + u.cache_creation_input_tokens,
					cachedInput: u.cache_read_input_tokens,
					output: u.output_tokens
				}
			};
		}
	};
}
