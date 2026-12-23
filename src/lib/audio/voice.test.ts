import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createVoice } from './voice.ts';

let played: { src: string; done: (ok: boolean) => void }[];
let shown: (string | null)[];
let voice: ReturnType<typeof createVoice>;
const srcs = () => played.map((p) => p.src);

beforeEach(() => {
	vi.useFakeTimers();
	played = [];
	shown = [];
	voice = createVoice(
		(src, _rate, done) => played.push({ src, done }),
		(s) => shown.push(s?.text ?? null)
	);
	return () => vi.useRealTimers();
});

describe('voice', () => {
	it('robot lines wait for each other', () => {
		voice.say('kopp.hello');
		voice.say('tilk.hello');
		expect(srcs()).toEqual(['/voice/kopp.hello.ogg']);
		played[0].done(true);
		expect(srcs()).toEqual(['/voice/kopp.hello.ogg', '/voice/tilk.hello.ogg']);
		played[1].done(true);
		expect(shown.at(-1)).toBeNull();
	});

	it('hush drops what is said and what waits, and the next line starts at once', () => {
		voice.say('kopp.hello');
		voice.say('tilk.hello');
		voice.hush();
		expect(shown.at(-1)).toBeNull();
		voice.say('count.3');
		expect(srcs()).toEqual(['/voice/kopp.hello.ogg', '/voice/count.3.ogg']);
		played[0].done(true); // the old line's end changes nothing
		expect(srcs()).toHaveLength(2);
	});

	it('a new button name replaces the old one, whose end changes nothing', () => {
		voice.say('ui.build');
		voice.say('ui.build'); // still being said
		voice.say('ui.catalog');
		expect(srcs()).toEqual(['/voice/ui.build.ogg', '/voice/ui.catalog.ogg']);
		voice.say('kopp.hello');
		played[0].done(true);
		expect(played).toHaveLength(2);
		played[1].done(true);
		expect(srcs()[2]).toBe('/voice/kopp.hello.ogg');
	});

	it('a button name waits for the robot, and only the newest is said', () => {
		voice.say('kopp.hello');
		voice.say('ui.build');
		voice.say('ui.catalog');
		expect(played).toHaveLength(1);
		played[0].done(true);
		expect(srcs()[1]).toBe('/voice/ui.catalog.ogg');
		played[1].done(true);
		expect(played).toHaveLength(2);
	});

	it('an answer to the child goes before the robots talking to each other', () => {
		voice.say('piilu.hello');
		voice.say('tilk.hello');
		voice.say('sentences.kopp.tower');
		voice.say('kopp.gotIt', 'kopp', true);
		for (let i = 0; i < 3; i++) played[i].done(true);
		expect(srcs()).toEqual(
			['piilu.hello', 'sentences.kopp.tower', 'kopp.gotIt', 'tilk.hello'].map(
				(id) => `/voice/${id}.ogg`
			)
		);
	});

	it('can be waited for, also when the line does not play or another replaces it', async () => {
		const over = vi.fn();
		void voice.saying('ui.sayNow').then(over);
		await vi.advanceTimersByTimeAsync(100);
		expect(over).not.toHaveBeenCalled();
		played[0].done(false);
		await vi.advanceTimersByTimeAsync(0);
		expect(over).toHaveBeenCalledTimes(1);
		void voice.saying('ui.sayNow').then(over);
		voice.say('ui.build');
		await vi.advanceTimersByTimeAsync(0);
		expect(over).toHaveBeenCalledTimes(2);
		voice.enable(false);
		await voice.saying('ui.sayNow');
	});

	it('waits for a robot whose turn is still to come, and hush ends the waiting', async () => {
		const over = vi.fn();
		voice.say('tilk.hello');
		void voice.saying('kopp.whichLetter').then(over);
		played[0].done(true);
		await vi.advanceTimersByTimeAsync(0);
		expect(over).not.toHaveBeenCalled();
		played[1].done(true);
		await vi.advanceTimersByTimeAsync(0);
		expect(over).toHaveBeenCalledTimes(1);
		voice.say('tilk.hello');
		void voice.saying('kopp.whichLetter').then(over);
		voice.hush();
		await vi.advanceTimersByTimeAsync(0);
		expect(over).toHaveBeenCalledTimes(2);
	});

	it('any other text goes to the server', () => {
		voice.say('Ehitan torni!', 'piilu');
		expect(srcs()).toEqual(['/api/tts?who=piilu&text=Ehitan+torni%21']);
	});

	it('without sound the bubbles still come and go, and buttons are silent', () => {
		voice.enable(false);
		voice.say('ui.build');
		expect(shown).toEqual([]);
		voice.say('kopp.done1');
		expect(shown).toEqual(['Valmis! Vaata!']);
		vi.advanceTimersByTime(3000);
		expect(shown.at(-1)).toBeNull();
		expect(played).toEqual([]);
	});

	it('a file that does not play leaves the bubble up for a while', () => {
		voice.say('kopp.done1');
		played[0].done(false);
		expect(shown).toHaveLength(1);
		vi.advanceTimersByTime(3000);
		expect(shown.at(-1)).toBeNull();
	});

	it('a new line the server cannot make is spoken by its backup recording', () => {
		voice.say('Ehitan raketi!', 'kopp', true, 'kopp.preview');
		played[0].done(false);
		expect(srcs()[1]).toBe('/voice/kopp.preview.ogg');
		expect(shown).toEqual(['Ehitan raketi!']);
		played[1].done(true);
		expect(shown.at(-1)).toBeNull();
	});
});
