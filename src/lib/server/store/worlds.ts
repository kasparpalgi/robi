import { randomBytes } from 'node:crypto';
import { copyFile, mkdir, open, readFile, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { parseSave, type WorldSave } from '#lib/shared/save.ts';

// World storage: `data/worlds/<id>/world.json` plus a daily copy in `snapshots/YYYY-MM-DD.json`
// (doc/plan/05-data-models.md). Every write goes to a temporary file first and is renamed over
// the old one, so a crash leaves the previous save whole.

export const MAX_BYTES = 5 * 1024 * 1024;
export const KEEP_SNAPSHOTS = 30;
const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class BadSave extends Error {}

export const validId = (id: string) => ID.test(id);

export function createStore(dir: string, now: () => Date = () => new Date()) {
	const folder = (id: string) => {
		if (!validId(id)) throw new BadSave('bad world id');
		return join(dir, 'worlds', id);
	};

	async function writeAtomic(path: string, text: string) {
		const tmp = `${path}.${randomBytes(4).toString('hex')}.tmp`;
		const file = await open(tmp, 'w');
		try {
			await file.writeFile(text);
			await file.sync();
		} finally {
			await file.close();
		}
		await rename(tmp, path);
	}

	const readSave = async (path: string) => {
		try {
			return parseSave(JSON.parse(await readFile(path, 'utf8')));
		} catch (e) {
			if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
			throw e;
		}
	};

	/** The saved world, or null if there is none yet. Throws if the file is damaged. */
	const load = async (id: string) => readSave(join(folder(id), 'world.json'));

	/** Checks the text and stores it. Keeps one snapshot per day. Throws BadSave if it is not a world. */
	async function save(id: string, text: string): Promise<WorldSave> {
		if (text.length > MAX_BYTES) throw new BadSave('too big');
		let world: WorldSave;
		try {
			world = parseSave(JSON.parse(text));
		} catch {
			throw new BadSave('not a world save');
		}
		if (world.id !== id) throw new BadSave('wrong world id');
		const root = folder(id);
		await mkdir(join(root, 'snapshots'), { recursive: true });
		await writeAtomic(join(root, 'world.json'), JSON.stringify(world));
		const today = join(root, 'snapshots', `${now().toISOString().slice(0, 10)}.json`);
		await copyFile(
			join(root, 'world.json'),
			today,
			1 /* COPYFILE_EXCL: keep the day's first */
		).catch((e) => {
			if (e.code !== 'EEXIST') throw e;
		});
		const old = (await list(id)).slice(KEEP_SNAPSHOTS);
		await Promise.all(old.map((d) => rm(join(root, 'snapshots', `${d}.json`))));
		return world;
	}

	/** The snapshot dates, newest first. */
	async function list(id: string): Promise<string[]> {
		const names = await readdir(join(folder(id), 'snapshots')).catch(() => []);
		return names
			.filter((n) => n.endsWith('.json') && DAY.test(n.slice(0, -5)))
			.map((n) => n.slice(0, -5))
			.sort()
			.reverse();
	}

	/** Makes a snapshot the current world. */
	async function restore(id: string, date: string) {
		if (!DAY.test(date)) throw new BadSave('bad date');
		const world = await readSave(join(folder(id), 'snapshots', `${date}.json`));
		if (!world) throw new BadSave('no such snapshot');
		await writeAtomic(join(folder(id), 'world.json'), JSON.stringify(world));
	}

	/** The ids of the stored worlds. */
	const ids = async () =>
		(await readdir(join(dir, 'worlds')).catch(() => [])).filter(validId).sort();

	return { load, save, list, restore, ids };
}

export const worlds = createStore(process.env.DATA_DIR ?? './data');
