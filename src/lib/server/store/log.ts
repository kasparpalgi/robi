import { appendFile, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

// The AI log, `data/logs/ai-YYYY-MM-DD.jsonl` (doc/plan/05-data-models.md › AI log): one line for each
// AI request, blocked or not, with its cost. Only the parent reads it. Kept 30 days (06 › GDPR).

export const KEEP_DAYS = 30;

export interface AiLogEntry {
	t: string; // ISO time
	kind: 'plan' | 'talk' | 'maker' | 'check' | 'stt';
	robot?: string;
	input: string; // what the child said, after the input check
	output?: unknown;
	blocked?: 'input' | 'output' | 'budget' | 'off' | 'invalid';
	model: string; // "offline" when the offline matcher answered
	usage: { input: number; cachedInput: number; output: number };
	costUsd: number;
	ms: number;
}

const NAME = /^ai-(\d{4}-\d{2}-\d{2})\.jsonl$/;

export function createLog(dir: string, now: () => Date = () => new Date()) {
	const folder = join(dir, 'logs');
	const file = (date: string) => join(folder, `ai-${date}.jsonl`);

	/** The days that have a log, newest first. */
	const days = async () =>
		(await readdir(folder).catch(() => [] as string[]))
			.flatMap((n) => NAME.exec(n)?.[1] ?? [])
			.toSorted()
			.reverse();

	async function prune() {
		const oldest = new Date(now().getTime() - KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
		for (const d of await days()) if (d < oldest) await rm(file(d), { force: true });
	}

	let pruned = '';
	return {
		days,
		async append(entry: Omit<AiLogEntry, 't'>) {
			const t = now().toISOString();
			await mkdir(folder, { recursive: true });
			await appendFile(file(t.slice(0, 10)), JSON.stringify({ t, ...entry }) + '\n', {
				mode: 0o600
			});
			if (pruned === t.slice(0, 10)) return;
			pruned = t.slice(0, 10);
			await prune();
		},
		/** One day's entries, oldest first. A damaged line is skipped. */
		async read(date: string): Promise<AiLogEntry[]> {
			if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
			const text = await readFile(file(date), 'utf8').catch(() => '');
			return text.split('\n').flatMap((line) => {
				try {
					return line ? [JSON.parse(line) as AiLogEntry] : [];
				} catch {
					return [];
				}
			});
		}
	};
}

export type AiLog = ReturnType<typeof createLog>;
export const aiLog = createLog(process.env.DATA_DIR ?? './data');
