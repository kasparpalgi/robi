import { existsSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { nextSong } from './music.ts';

afterEach(() => vi.unstubAllGlobals());

function keep(kept: Record<string, string> = {}) {
	vi.stubGlobal('localStorage', {
		getItem: (k: string) => kept[k] ?? null,
		setItem: (k: string, v: string) => (kept[k] = v)
	});
}

it('plays three songs in turn, and then the first one again', () => {
	keep();
	const played = [1, 2, 3, 4].map(() => {
		const { src, heard } = nextSong();
		heard();
		heard(); // the player says so many times
		return src;
	});
	expect(new Set(played).size).toBe(3);
	expect(played[3]).toBe(played[0]);
	for (const src of played) expect(existsSync(`static${decodeURI(src)}`), src).toBe(true);
});

it('keeps the turn of a song that nobody heard', () => {
	keep();
	expect(nextSong().src).toBe(nextSong().src);
});

it('plays the first one where the browser keeps nothing', () => {
	const no = () => {
		throw new Error('SecurityError');
	};
	vi.stubGlobal('localStorage', { getItem: no, setItem: no });
	const { src, heard } = nextSong();
	heard();
	expect(nextSong().src).toBe(src);
});
