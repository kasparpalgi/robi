import { view } from '#lib/game.svelte.ts';
import { Learning, answer, isoDay } from '#lib/shared/learning.ts';

// What the child has learnt lives on the server (`/api/learning`). When it is away nothing is asked,
// and an answer that does not get through is only asked again another day.

const urlOf = (who: string) => `/api/learning?${new URLSearchParams({ who })}`;

export async function getLearning(who: string): Promise<Learning | null> {
	try {
		const res = await fetch(urlOf(who), { signal: AbortSignal.timeout(3000) });
		return res.ok ? Learning.parse(await res.json()) : null;
	} catch {
		return null;
	}
}

export type Send = (what: string, right: boolean) => void;
/** Writes down one answer about a letter or a word, here and (`send`) on the server. */
export function learn(what: string, right: boolean, send: Send) {
	view.learning = { ...view.learning, [what]: answer(view.learning?.[what], right, isoDay()) };
	send(what, right);
}

/** For the child `who`. */
export const sendAnswer =
	(who: string): Send =>
	(letter, right) => {
		fetch(urlOf(who), {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ letter, right }),
			keepalive: true
		}).catch(() => {});
	};
