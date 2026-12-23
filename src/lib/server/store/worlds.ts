import { randomBytes } from 'node:crypto';
import { copyFile, mkdir, open, readFile, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { AiState, aiStateOf } from '#lib/shared/ai-state.ts';
import { parseSave, type WorldSave } from '#lib/shared/save.ts';

// World storage: `data/worlds/<id>/world.json` plus a daily copy in `snapshots/YYYY-MM-DD.json`
// (doc/plan/05-data-models.md) and `snapshots/YYYY-MM-DDTHHMMSS.json` for a save that came too late, and the robots' memory in `ai.json` beside it. Every write goes to a temporary file first and is renamed over
// the old one, so a crash leaves the previous save whole.

export const MAX_BYTES = 5 * 1024 * 1024;
export const KEEP_SNAPSHOTS = 30;
const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const COPY = /^\d{4}-\d{2}-\d{2}(T\d{6})?$/; // of a day, or set aside at a time (UTC)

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

	/** What the robots remember. Nothing yet, or a damaged file, is an empty memory. */
	const loadAi = async (id: string): Promise<AiState> => {
		const text = await readFile(join(folder(id), 'ai.json'), 'utf8').catch(() => '{}');
		try {
			return aiStateOf(JSON.parse(text));
		} catch {
			return aiStateOf({});
		}
	};

	/** The world in the text, and the robots' memory in its `ai`. Throws BadSave if it is not a world. */
	function read(id: string, text: string) {
		if (text.length > MAX_BYTES) throw new BadSave('too big');
		let world: WorldSave;
		let ai: ReturnType<typeof AiState.safeParse>;
		try {
			const json = JSON.parse(text);
			world = parseSave(json); // leaves `ai` out
			ai = AiState.safeParse(json.ai);
		} catch {
			throw new BadSave('not a world save');
		}
		if (world.id !== id) throw new BadSave('wrong world id');
		return { world, ai };
	}

	/** Checks the text and stores it. Keeps one snapshot per day. */
	async function save(id: string, text: string): Promise<WorldSave> {
		const { world, ai } = read(id, text);
		const root = folder(id);
		await mkdir(join(root, 'snapshots'), { recursive: true });
		await writeAtomic(join(root, 'world.json'), JSON.stringify(world));
		if (ai.success) await writeAtomic(join(root, 'ai.json'), JSON.stringify(ai.data));
		const today = join(root, 'snapshots', `${now().toISOString().slice(0, 10)}.json`);
		await copyFile(
			join(root, 'world.json'),
			today,
			1 /* COPYFILE_EXCL: keep the day's first */
		).catch((e) => {
			if (e.code !== 'EEXIST') throw e;
		});
		await prune(id);
		return world;
	}

	/** Keeps a save beside the island, not over it: another page has got the island since. The parent can take it back. */
	async function aside(id: string, text: string) {
		const { world } = read(id, text);
		const root = join(folder(id), 'snapshots');
		await mkdir(root, { recursive: true });
		const time = now().toISOString().slice(0, 19).replaceAll(':', '');
		await writeAtomic(join(root, `${time}.json`), JSON.stringify(world));
		await prune(id);
	}

	async function prune(id: string) {
		const old = (await list(id)).slice(KEEP_SNAPSHOTS);
		await Promise.all(old.map((d) => rm(join(folder(id), 'snapshots', `${d}.json`))));
	}

	/** The snapshot dates, newest first. */
	async function list(id: string): Promise<string[]> {
		const names = await readdir(join(folder(id), 'snapshots')).catch(() => []);
		return names
			.filter((n) => n.endsWith('.json') && COPY.test(n.slice(0, -5)))
			.map((n) => n.slice(0, -5))
			.sort()
			.reverse();
	}

	/** Makes a snapshot the current world. */
	async function restore(id: string, date: string) {
		if (!COPY.test(date)) throw new BadSave('bad date');
		const world = await readSave(join(folder(id), 'snapshots', `${date}.json`));
		if (!world) throw new BadSave('no such snapshot');
		await writeAtomic(join(folder(id), 'world.json'), JSON.stringify(world));
	}

	/** The ids of the stored worlds. */
	const ids = async () =>
		(await readdir(join(dir, 'worlds')).catch(() => [])).filter(validId).sort();

	return { load, loadAi, save, aside, list, restore, ids };
}

export const worlds = createStore(process.env.DATA_DIR ?? './data');
