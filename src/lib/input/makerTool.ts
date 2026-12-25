import { closePanels, view } from '#lib/game.svelte.ts';
import { transcribe } from '#lib/input/talk.ts';
import type { MakerReply } from '#lib/shared/maker.ts';

// 🛠️: an older child talks with Kopp about the game itself, aloud or by typing. Kopp answers, and may offer a task. ✔ sends
// it to be made (server/maker.ts), and ui/Newer.svelte opens the new game when it is there.

const KEPT = 20; // lines of the talk that stay

export interface MakerDeps {
	who: string;
	/** Says these one after the other, instead of what was being said. */
	say: (...lines: string[]) => void;
	fetch: typeof fetch;
}

export function createMakerTool({ who, say, fetch }: MakerDeps) {
	const send = async (method: 'POST' | 'PUT', body: object) => {
		const res = await fetch('/api/maker', {
			method,
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ who, ...body }),
			signal: AbortSignal.timeout(60_000)
		});
		if (!res.ok) throw new Error(`/api/maker: ${res.status}`);
		return res.json();
	};
	async function look() {
		const res = await fetch('/api/maker').catch(() => null);
		const asked = res?.ok ? await res.json() : [];
		if (view.making) view.making.asked = asked;
	}
	/** Does this while Kopp thinks. What comes back too late, when the card is shut, is dropped. */
	async function busy(work: (open: () => boolean) => Promise<void>) {
		const card = view.making;
		if (!card || card.busy) return;
		card.busy = true;
		const open = () => view.making === card;
		try {
			await work(open);
		} catch {
			if (open()) say('kopp.failed');
		}
		card.busy = false;
	}
	async function answer(text: string, open: () => boolean) {
		const card = view.making!;
		card.offer = null;
		card.said = [...card.said, { by: 'child' as const, text }].slice(-KEPT);
		const reply: MakerReply = await send('POST', { said: card.said });
		if (!open()) return;
		if ('line' in reply) return say(reply.line);
		card.said.push({ by: 'kopp', text: reply.say.join(' ') });
		card.offer = reply.offer;
		say(...reply.say);
	}

	return {
		open() {
			closePanels();
			view.making = { said: [], offer: null, asked: [], busy: false };
			say('kopp.maker');
			void look();
		},
		/** Typed words. */
		ask: (text: string) => busy((open) => answer(text, open)),
		/** Spoken ones: a recording, or null when 🎤 was only tapped. */
		async heard(wav: Blob | null) {
			if (!wav) return say('kopp.holdToTalk');
			await busy(async (open) => {
				const text = await transcribe(wav, fetch);
				if (!open()) return;
				if (text) await answer(text, open);
				else say('kopp.notUnderstood');
			});
		},
		yes: () =>
			busy(async (open) => {
				const card = view.making!;
				const { line } = await send('PUT', { id: card.offer!.id });
				if (!open()) return;
				if (line !== 'kopp.failed') card.offer = null;
				say(line);
				await look();
			}),
		no() {
			if (view.making) view.making.offer = null;
			say('kopp.makerNo');
		}
	};
}
export type MakerTool = ReturnType<typeof createMakerTool>;
