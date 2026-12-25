import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { isoDay } from '#lib/shared/learning.ts';
import type { Asked, MakerReply, Said, Task } from '#lib/shared/maker.ts';
import type { Profile } from '#lib/shared/profile.ts';
import { gateway } from './ai/index.ts';
import { env } from './env.ts';
import { createQueue, type Queue } from './github.ts';
import { createJsonStore } from './store/json.ts';
import { profileStore } from './store/profiles.ts';

// 🛠️ (#43): an older child tells Kopp what to change in the game itself. Kopp only talks, or offers a task. ✔ puts the
// task in the queue on GitHub, a coding agent makes it, and scripts/update.sh brings the new game to this server.
// Only for a child whose parent has turned it on. What the child said stays in the AI log: the repository is public,
// so it gets only the task that the model wrote.

export const PER_DAY = 5; // tasks, for the whole family
const LISTED = 6; // the newest ones, on the card and for the model
const FRESH = 60_000; // ms: how old the list of files may be

const Made = z.object({
	asked: z.array(z.object({ stem: z.string(), title: z.string(), day: z.string() })).default([])
});

export interface MakerDeps {
	dir: string;
	queue: Queue | null;
	children: () => Promise<Pick<Profile, 'id' | 'maker'>[]>;
	answer: (said: Said, asked: string) => ReturnType<typeof gateway.maker>;
	now?: () => Date;
}

export function createMaker({ dir, queue, children, answer, now = () => new Date() }: MakerDeps) {
	const store = createJsonStore(dir, 'maker.json', (raw) => Made.parse(raw));
	const offers = new Map<string, { id: string; task: Task }>(); // what waits for ✔, by child: only the last one
	let files: { at: number; names: Promise<string[]> } | null = null;

	const may = async (who: string) =>
		queue !== null && (await children()).some((c) => c.id === who && c.maker);

	/** The newest tasks, and how far they are. When GitHub doesn't answer, they wait. */
	async function list(): Promise<Asked[]> {
		const { asked } = await store.load();
		if (!queue || !asked.length) return [];
		if (!files || now().getTime() - files.at > FRESH)
			files = { at: now().getTime(), names: queue.files().catch(() => []) };
		const names = await files.names;
		return asked.slice(-LISTED).map(({ stem, title }) => ({
			title,
			state: names.includes(`${stem}-DONE.md`)
				? 'done'
				: names.includes(`${stem}-BLOCKED.md`)
					? 'blocked'
					: 'waiting'
		}));
	}

	return {
		on: queue !== null,
		list,
		may,
		/** Kopp's answer, and the task it offers to make. */
		async talk(who: string, said: Said): Promise<MakerReply> {
			offers.delete(who);
			const known = (await list()).map((a) => `- ${a.title} (${a.state})`).join('\n');
			const reply = await answer(said, known);
			if ('line' in reply) return reply;
			const { say, task } = reply;
			if (!task) return { say, offer: null };
			const id = randomUUID();
			offers.set(who, { id, task });
			return { say, offer: { id, title: task.title } };
		},
		/** ✔: the task goes to work. Gives back Kopp's line. */
		async start(who: string, id: string): Promise<string> {
			const offer = offers.get(who);
			if (!queue || offer?.id !== id) return 'kopp.failed';
			offers.delete(who); // before any wait: a second ✔ must not make it twice
			const { task } = offer;
			const day = isoDay(now());
			const { asked } = await store.load();
			if (asked.filter((a) => a.day === day).length >= PER_DAY) return 'kopp.makerFull';
			try {
				const stem = await queue.add(task);
				await store.update((m) => void m.asked.push({ stem, title: task.title, day }));
				return 'kopp.makerSent';
			} catch (e) {
				console.error('maker', e);
				offers.set(who, offer); // ✔ can be tried again
				return 'kopp.failed';
			}
		}
	};
}

export const maker = createMaker({
	dir: env.DATA_DIR ?? './data',
	queue: env.MAKER_REPO ? createQueue(env.MAKER_REPO) : null,
	children: profileStore.load,
	answer: gateway.maker
});
