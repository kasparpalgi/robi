import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Settings } from '#lib/shared/settings.ts';

// `data/settings.json`. Written to a temporary file and renamed, like the worlds.

const today = (now: Date) => now.toISOString().slice(0, 10);

export function createSettingsStore(dir: string, now: () => Date = () => new Date()) {
	const path = join(dir, 'settings.json');

	/** The settings. A new day starts with no play time and no extra minutes. */
	async function load(): Promise<Settings> {
		let raw: unknown = {};
		try {
			raw = JSON.parse(await readFile(path, 'utf8'));
		} catch (e) {
			if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
		}
		const s = Settings.parse(raw);
		const date = today(now());
		if (s.usage.date !== date) {
			s.usage = { date, seconds: 0 };
			s.session.extraToday = 0;
		}
		return s;
	}

	async function save(s: Settings) {
		await mkdir(dir, { recursive: true });
		const tmp = `${path}.${randomBytes(4).toString('hex')}.tmp`;
		await writeFile(tmp, JSON.stringify(Settings.parse(s), null, '\t'), { mode: 0o600 });
		await rename(tmp, path);
	}

	/** Changes the settings and stores them. Calls are queued, so two at once cannot lose a change. */
	let queue: Promise<unknown> = Promise.resolve();
	function update(change: (s: Settings) => void): Promise<Settings> {
		const run = queue.then(async () => {
			const s = await load();
			change(s);
			await save(s);
			return s;
		});
		queue = run.catch(() => {});
		return run;
	}

	return { load, update };
}

export const settingsStore = createSettingsStore(process.env.DATA_DIR ?? './data');
