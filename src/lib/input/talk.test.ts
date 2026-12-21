import { beforeEach, expect, it, vi } from 'vitest';
import { createTalk } from './talk.ts';

const wav = new Blob(['wav']);
let heard: string | null; // what the speech recognition says, or null when the server is away
const [say, pictures] = [vi.fn(), vi.fn()];
const ask = vi.fn(async (text: string) => (text === 'mhm' ? 'kopp.aiOff' : null));
const fetch = vi.fn(async () =>
	heard === null ? new Response(null, { status: 502 }) : Response.json({ text: heard })
);
let talk: (wav: Blob | null) => Promise<void>;
beforeEach(() => {
	vi.clearAllMocks();
	talk = createTalk({ ask, say, pictures, fetch: fetch as never });
});

it('passes on what was heard, and says nothing itself when it was understood', async () => {
	heard = 'Kopp, ehita torn';
	await talk(wav);
	expect(ask).toHaveBeenCalledWith('Kopp, ehita torn');
	expect(say).not.toHaveBeenCalled();
});

it('two misses in a row open the pictures, and a tap on 🎤 is not a miss', async () => {
	heard = 'mhm';
	await talk(wav);
	expect(say).toHaveBeenLastCalledWith('kopp.notUnderstood');
	await talk(null);
	expect(say).toHaveBeenLastCalledWith('kopp.holdToTalk');
	expect(pictures).not.toHaveBeenCalled();
	heard = null;
	await talk(wav);
	expect(say).toHaveBeenLastCalledWith('kopp.usePictures');
	expect(pictures).toHaveBeenCalledTimes(1);
	await talk(wav); // counted from the start again
	expect(say).toHaveBeenLastCalledWith('kopp.failed');
	expect(pictures).toHaveBeenCalledTimes(1);
});
