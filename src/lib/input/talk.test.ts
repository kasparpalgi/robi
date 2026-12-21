import { beforeEach, expect, it, vi } from 'vitest';
import { offlineMatch } from '#lib/sim/robots/offlineMatch.ts';
import { createTalk } from './talk.ts';

const wav = new Blob(['wav']);
let replies: Record<string, unknown>;
const [show, say, pictures] = [vi.fn(), vi.fn(), vi.fn()];
const fetch = vi.fn(async (url: string) =>
	replies[url] ? Response.json(replies[url]) : new Response(null, { status: 502 })
);
let talk: (wav: Blob | null) => Promise<void>;
beforeEach(() => {
	vi.clearAllMocks();
	talk = createTalk({ show, say, pictures, fetch: fetch as never });
});

it('reads back an order it knows, without asking the AI', async () => {
	replies = { '/api/stt': { text: 'Kopp, ehita torn' } };
	await talk(wav);
	expect(show).toHaveBeenCalledWith({ robot: 'kopp', job: 'build', thing: 'tower', params: {} });
	expect(fetch).toHaveBeenCalledTimes(1);
});

it('asks the AI for other words', async () => {
	const { plan } = offlineMatch('ehita maja')!;
	replies = {
		'/api/stt': { text: 'tahan kodu kus elada' },
		'/api/ai/plan': { plan, source: 'ai' }
	};
	await talk(wav);
	expect(show).toHaveBeenCalledWith(expect.objectContaining({ thing: 'house' }));
	replies['/api/ai/plan'] = { blocked: true, line: 'kopp.notThat' };
	await talk(wav);
	expect(say).toHaveBeenLastCalledWith('kopp.notThat');
	const chat = { ...plan, intent: 'talk', say: 'Tere!', build: { name: '', parts: [] } };
	replies['/api/ai/plan'] = { plan: chat, source: 'ai' };
	await talk(wav);
	expect(say).toHaveBeenLastCalledWith('Tere!', 'kopp');
	expect(pictures).not.toHaveBeenCalled();
});

it('two misses in a row open the pictures, and a tap on 🎤 is not a miss', async () => {
	replies = { '/api/stt': { text: 'mhm' }, '/api/ai/plan': { offline: true, plan: null } };
	await talk(wav);
	expect(say).toHaveBeenLastCalledWith('kopp.notUnderstood');
	await talk(null);
	expect(say).toHaveBeenLastCalledWith('kopp.holdToTalk');
	expect(pictures).not.toHaveBeenCalled();
	replies = {}; // the server is away
	await talk(wav);
	expect(say).toHaveBeenLastCalledWith('kopp.usePictures');
	expect(pictures).toHaveBeenCalledTimes(1);
	await talk(wav); // counted from the start again
	expect(say).toHaveBeenLastCalledWith('kopp.failed');
	expect(pictures).toHaveBeenCalledTimes(1);
});
