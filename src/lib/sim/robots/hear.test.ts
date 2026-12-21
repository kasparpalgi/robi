import { describe, expect, it } from 'vitest';
import { et } from '#lib/i18n/et.ts';
import { offlineMatch } from './offlineMatch.ts';
import { hearOrder, orderOf } from './hear.ts';
import { sentenceOf } from './menu.ts';

/** "kopp build tower", as short as the tests need. */
const heard = (text: string) => {
	const o = hearOrder(text);
	return o && [o.robot, o.job, o.thing].filter(Boolean).join(' ');
};

describe('hearing an order', () => {
	it.each([
		['Kopp, ehita torn.', 'kopp build tower'],
		['ehita mulle maja', 'kopp build house'],
		['Kopp, tee mulle puumaja!', 'kopp build treehouse'],
		['ehita liumäega torn', 'kopp build slideTower'],
		['ehita liumägi', 'kopp build slideTower'],
		['Kopp, ehita tee', 'kopp build path'],
		['torn', 'kopp build tower'],
		['tilk istuta porgandeid', 'tilk plant carrot'],
		['Tilk, korja porgandid!', 'tilk harvest'],
		['kasta lilli', 'tilk water'],
		['Piilu, uuri koobast', 'piilu explore cave'],
		['uuri mäge', 'piilu explore hill'],
		['Piilu, too klotse', 'piilu transport blocks'],
		['too klotse', 'kopp transport blocks'],
		['Piilu tule siia', 'piilu come'],
		['tule siia ja ehita torn', 'kopp build tower']
	])('%s → %s', (text, order) => expect(heard(text)).toBe(order));

	it.each([
		['Kop, ehida torm', 'kopp build tower'],
		['kopp ehita puu maja', 'kopp build treehouse'],
		['ehita looma aed', 'kopp build animalPen'],
		['ehita pasein', 'kopp build pool'],
		['tilk istuda porkandeid', 'tilk plant carrot'],
		['piilo uuri koopast', 'piilu explore cave'],
		// As Estonian Whisper really wrote them.
		['Piilu Uurikoobast.', 'piilu explore cave'],
		['Koppi too mulle klatse!', 'kopp transport blocks'],
		['Tilp korjab porgandit.', 'tilk harvest']
	])('forgives what was misheard: %s → %s', (text, order) => expect(heard(text)).toBe(order));

	it('gives the job to a robot that can do it', () =>
		expect(heard('Kopp, istuta lill')).toBe('tilk plant flower'));

	it('takes the size along', () => {
		expect(hearOrder('ehita suur loss')).toMatchObject({ thing: 'castle', params: { size: 15 } });
		expect(hearOrder('ehita väike torn')).toMatchObject({ params: { height: 5 } });
		expect(hearOrder('ehita torn')).toMatchObject({ params: {} });
	});

	it.each(['', 'räägi mulle lugu', 'Kopp', 'ehita midagi', 'ma tahan lendavat autot'])(
		'does not guess: "%s"',
		(text) => expect(hearOrder(text)).toBeNull()
	);

	it('understands every wish of the recording page and every sentence it reads back', () => {
		for (const [id, text] of Object.entries(et.wishes))
			expect(hearOrder(text), text).toMatchObject(
				['water', 'harvest', 'come'].includes(id) ? { job: id } : { thing: id }
			);
		for (const [robot, lines] of Object.entries(et.sentences))
			for (const [id, text] of Object.entries(lines)) {
				if (id === 'help') continue; // not on the menu yet
				expect(sentenceOf(hearOrder(text)!), text).toBe(`sentences.${robot}.${id}`);
			}
	});
});

it('an AI plan becomes the order of its first structure or plant', () => {
	expect(orderOf(offlineMatch('suur puumaja ja bassein')!.plan)).toEqual({
		robot: 'kopp',
		job: 'build',
		thing: 'treehouse',
		params: { size: 'L' }
	});
	expect(orderOf(offlineMatch('istuta kolm lille')!.plan)).toMatchObject({
		robot: 'tilk',
		thing: 'flower'
	});
	expect(orderOf(offlineMatch('ehita auto')!.plan)).toBeNull();
});
