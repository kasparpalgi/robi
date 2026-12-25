import { describe, expect, it } from 'vitest';
import { createQueue, slugOf, taskFile } from './github.ts';

const TASK = { title: 'Kiirpaadile turbonupp', what: 'A turbo button in the boat race.' };

describe('slugOf', () => {
	it('makes a file name of plain letters', () => {
		expect(slugOf('Kiirpaadile turbonupp!')).toBe('kiirpaadileTurbonupp');
		expect(slugOf('Jässu õpib 3 trikki')).toBe('jassuOpib3Trikki');
		expect(slugOf('../../../.env')).toBe('env');
		expect(slugOf('💥')).toBe('fromTheGame');
		expect(slugOf('Väga pikk pealkiri ühest suurest muudatusest').length).toBeLessThanOrEqual(24);
	});
});

describe('the queue on GitHub', () => {
	it('makes an issue, and a task file with its number on main', async () => {
		const calls: { args: string[]; body?: object }[] = [];
		const queue = createQueue('a/b', async (args, body) => {
			calls.push({ args, body });
			return args[0].endsWith('/issues') ? '57\n' : '';
		});
		expect(await queue.add(TASK)).toBe('057-kiirpaadileTurbonupp');
		expect(calls.map((c) => c.args[0])).toEqual([
			'repos/a/b/issues',
			'repos/a/b/contents/doc/todo/057-kiirpaadileTurbonupp-TODO.md'
		]);
		const file = calls[1].body as { content: string; branch: string };
		expect(file.branch).toBe('main');
		expect(Buffer.from(file.content, 'base64').toString()).toBe(taskFile(57, TASK));
	});

	it('closes the issue again when the file could not be made', async () => {
		const calls: string[] = [];
		const queue = createQueue('a/b', async (args) => {
			calls.push(args.slice(0, 3).join(' '));
			if (args.includes('PUT')) throw new Error('no');
			return '57';
		});
		await expect(queue.add(TASK)).rejects.toThrow('no');
		expect(calls.at(-1)).toBe('repos/a/b/issues/57 -X PATCH');
	});

	it('starts with the model, and puts the rules above the wish', () => {
		const text = taskFile(57, TASK);
		expect(text).toMatch(/^> Run with: /);
		expect(text).toContain('_GitHub issue #57_');
		expect(text.indexOf('Never touch the parent')).toBeLessThan(text.indexOf(TASK.what));
	});
});
