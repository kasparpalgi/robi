import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { claudeCodeProvider, hasClaude, type Run } from './claude-code.ts';

const Say = z.object({ say: z.string().max(140) });
const request = { model: 'haiku', system: 'Sa oled Kopp.', schema: Say, maxTokens: 200 };
const reply = (structured_output: unknown, is_error = false) =>
	JSON.stringify({
		is_error,
		structured_output,
		usage: {
			input_tokens: 2,
			cache_creation_input_tokens: 1190,
			cache_read_input_tokens: 0,
			output_tokens: 40
		}
	});

describe('the claude-code provider', () => {
	it('asks for the schema with no tools, and gives back the answer and its usage', async () => {
		let seen: { args: string[]; input: string } | undefined;
		const run: Run = async (args, input) => ((seen = { args, input }), reply({ say: 'Tere!' }));
		const out = await claudeCodeProvider(run).generate({
			...request,
			messages: [{ role: 'user', content: 'Mis su lemmikvärv on?' }]
		});
		expect(out).toEqual({
			data: { say: 'Tere!' },
			usage: { input: 1192, cachedInput: 0, output: 40 }
		});
		expect(seen!.input).toBe('Mis su lemmikvärv on?');
		const { args } = seen!;
		expect(args[args.indexOf('--tools') + 1]).toBe('');
		const schema = JSON.parse(args[args.indexOf('--json-schema') + 1]);
		expect(schema).toMatchObject({ type: 'object', required: ['say'] });
		expect(schema).not.toHaveProperty('$schema'); // the command line refuses it
	});

	it('turns a conversation into one prompt', async () => {
		let input = '';
		const run: Run = async (_, i) => ((input = i), reply({ say: 'Jah!' }));
		await claudeCodeProvider(run).generate({
			...request,
			messages: [
				{ role: 'user', content: 'Tere' },
				{ role: 'assistant', content: 'Tere!' },
				{ role: 'user', content: 'Ehitame?' }
			]
		});
		expect(input).toBe('Laps: Tere\nRobot: Tere!\nLaps: Ehitame?');
	});

	it.each([
		['an error', reply({ say: 'x' }, true)],
		['no answer', reply(undefined)],
		['another shape', '{}'],
		['something that is not JSON', 'oops']
	])('throws on %s, so the gateway can retry or go offline', async (_, out) => {
		const p = claudeCodeProvider(async () => out).generate({
			...request,
			messages: [{ role: 'user', content: 'Tere' }]
		});
		await expect(p).rejects.toThrow();
	});

	it('is there only when the command line is installed', () => {
		expect(hasClaude('/nowhere::/tmp')).toBe(false);
		expect(hasClaude(join(import.meta.dirname, '../../../../../tests/fixtures/bin'))).toBe(true);
	});
});
