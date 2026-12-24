import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * One JSON file in the data folder. `parse` checks what was read (`first()` when there is no file yet) and
 * what is written. Written to a temporary file and renamed, like the worlds.
 */
export function createJsonStore<T>(
	dir: string,
	name: string,
	parse: (raw: unknown) => T,
	first: () => unknown = () => ({})
) {
	const path = join(dir, name);

	async function load(): Promise<T> {
		let text: string;
		try {
			text = await readFile(path, 'utf8');
		} catch (e) {
			if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
			return parse(await first());
		}
		return parse(JSON.parse(text));
	}

	async function save(value: T) {
		await mkdir(dir, { recursive: true });
		const tmp = `${path}.${randomBytes(4).toString('hex')}.tmp`;
		await writeFile(tmp, JSON.stringify(parse(value), null, '\t'), { mode: 0o600 });
		await rename(tmp, path);
	}

	/** Changes the file. Calls are queued, so two at once cannot lose a change. */
	let queue: Promise<unknown> = Promise.resolve();
	function update(change: (value: T) => void): Promise<T> {
		const run = queue.then(async () => {
			const value = await load();
			change(value);
			await save(value);
			return value;
		});
		queue = run.catch(() => {});
		return run;
	}

	return { load, update };
}
