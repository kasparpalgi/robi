import { describe, expect, it } from 'vitest';
import { bank } from '#lib/i18n/bank.ts';
import { canSpell, letterId, letters } from '#lib/i18n/letters.ts';
import { createSpeller, type Lit } from './spell.ts';

const setup = () => {
	const log: (string | Lit)[] = [];
	const spell = createSpeller(async () => {});
	const read = (id: string, text: string, live = () => true, known = '') => {
		log.length = 0;
		const say = async (what: string) => void log.push(what);
		return spell({
			id,
			text,
			say,
			light: (l) => log.push(l),
			live,
			learnt: (l) => known.includes(l)
		});
	};
	return { log, read };
};

describe('reading a word out', () => {
	it('says each letter while it is big, then the whole word', async () => {
		const { log, read } = setup();
		await read('things.path', 'Öö ta');
		const letters = [0, 'letter.oe', 1, 'letter.oe', 3, 'letter.t', 4, 'letter.a']; // no space
		expect(log).toEqual([...letters, 'all', 'things.path', null]);
	});

	it('stops when the mouse leaves, without the whole word', async () => {
		const { log, read } = setup();
		await read('things.tree', 'Puu', () => log.length < 2);
		expect(log).toEqual([0, 'letter.p']);
	});

	it('flashes a letter that is learnt, without its sound', async () => {
		const { log, read } = setup();
		await read('things.tree', 'Puu', () => true, 'U');
		expect(log).toEqual([0, 'letter.p', 1, 2, 'all', 'things.tree', null]);
	});

	it('only reads a word whose letters are all learnt', async () => {
		const { log, read } = setup();
		await read('things.path', 'Öö ta', () => true, 'ÖTA');
		expect(log).toEqual(['all', 'things.path', null]);
	});

	it('only reads long words and sentences', () => {
		expect(['Maja', 'Porgandid', 'Vaata ringi'].map(canSpell)).toEqual([true, true, false]);
		expect(canSpell('Uuri.')).toBe(false);
	});

	it('has a sound for every letter of every word it spells', () => {
		const words = Object.values(bank).filter((l) => l.who === 'narrator' && canSpell(l.text));
		expect(words.length).toBeGreaterThan(60);
		const missing = words.flatMap((l) =>
			[...l.text.toUpperCase()].filter((c) => c !== ' ' && !letters[c])
		);
		expect(missing).toEqual([]);
		expect(new Set(Object.keys(letters).map(letterId)).size).toBe(24);
	});
});
