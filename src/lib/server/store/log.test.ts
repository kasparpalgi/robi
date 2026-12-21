import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createLog } from './log.ts';

let dir: string;
beforeEach(async () => (dir = await mkdtemp(join(tmpdir(), 'robi-'))));
afterEach(() => rm(dir, { recursive: true, force: true }));

const entry = {
	kind: 'plan' as const,
	input: 'torn',
	model: 'offline',
	usage: { input: 0, cachedInput: 0, output: 0 },
	costUsd: 0,
	ms: 0
};

describe('the AI log', () => {
	it('keeps one line per call, day by day, and forgets after 30 days', async () => {
		await mkdir(join(dir, 'logs'));
		await writeFile(
			join(dir, 'logs', 'ai-2026-10-01.jsonl'),
			JSON.stringify(entry) + '\n{broken\n'
		);
		const log = createLog(dir, () => new Date('2026-12-21T10:00:00Z'));
		await log.append(entry);
		await log.append({ ...entry, input: 'sild', blocked: 'budget' });
		expect(await log.days()).toEqual(['2026-12-21']);
		const today = await log.read('2026-12-21');
		expect(today.map((e) => [e.input, e.blocked])).toEqual([
			['torn', undefined],
			['sild', 'budget']
		]);
		expect(today[0].t).toBe('2026-12-21T10:00:00.000Z');
		expect(await log.read('../settings')).toEqual([]);
	});
});
