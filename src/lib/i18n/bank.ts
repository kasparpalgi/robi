import { catalog } from '#lib/sim/catalog/index.ts';
import { et } from './et.ts';
import { letterId, letters, type Sound } from './letters.ts';
import { kopp } from './lines/kopp.ts';
import { piilu } from './lines/piilu.ts';
import { tilk } from './lines/tilk.ts';

// Everything the game can say, by voice id: the words of `et.ts`, the object names and the robots'
// lines. `static/voice/<id>.ogg` is the recording of each (scripts/gen-voices.ts).

export type Robot = 'kopp' | 'tilk' | 'piilu';
export type Speaker = Robot | 'narrator'; // the narrator reads the buttons aloud
export type Lines = Record<string, readonly [icons: string, text: string]>;
export interface Line {
	text: string;
	who: Speaker;
	icons?: string;
	speed?: number; // slower than its speaker
	cut?: Sound['cut']; // only this part of the recording
}

/** A path as a plain file name: `mänguväljak` → `manguvaljak`. */
export const voiceId = (path: string) => path.normalize('NFD').replace(/\p{M}/gu, '');

type Words = string | readonly string[] | { [key: string]: Words };
const flatten = (words: Words, path: string): [string, Line][] =>
	typeof words === 'string'
		? [[voiceId(path), { text: words, who: 'narrator' }]]
		: Object.entries(words).flatMap(([k, w]) => flatten(w, path ? `${path}.${k}` : k));

const spoken = (who: Robot, lines: Lines): [string, Line][] =>
	Object.entries(lines).map(([k, [icons, text]]) => [`${who}.${k}`, { text, who, icons }]);

export const bank: Record<string, Line> = Object.fromEntries([
	...flatten(et, ''),
	...Object.values(catalog).map((d): [string, Line] => [
		d.voiceId,
		{ text: d.nameEt, who: 'narrator' }
	]),
	...Object.entries(letters).map(([letter, { say, speed, cut }]): [string, Line] => [
		letterId(letter),
		{ text: say, who: 'narrator', speed, cut }
	]),
	...spoken('kopp', kopp),
	...spoken('tilk', tilk),
	...spoken('piilu', piilu)
]);
