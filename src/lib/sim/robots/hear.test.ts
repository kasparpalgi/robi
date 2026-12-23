import { describe, expect, it } from 'vitest';
import { et } from '#lib/i18n/et.ts';
import { offlineMatch } from './offlineMatch.ts';
import { hearOrder, isWish, orderOf, wantsMore } from './hear.ts';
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
		['tule siia ja ehita torn', 'kopp build tower'],
		['Tilk, aita!', 'tilk help'],
		['Piilu, tule appi', 'piilu help'],
		['aita mul kasta', 'tilk water'],
		['aita ehitada maja', 'kopp build house']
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

	it.each([
		['TORN', 'kopp build tower'],
		['TRON', 'kopp build tower'],
		['MAJA', 'kopp build house'],
		['MJAA', 'kopp build house'],
		['LOSS', 'kopp build castle'],
		['SILD', 'kopp build bridge'],
		['AED', 'kopp build fenceRing'],
		['TEE', 'kopp build path'],
		['PUU', 'tilk plant tree'],
		['LILL', 'tilk plant flower']
	])('understands a word that is written: %s → %s', (text, order) =>
		expect(heard(text)).toBe(order)
	);

	it('gives the job to a robot that can do it', () =>
		expect(heard('Kopp, istuta lill')).toBe('tilk plant flower'));

	it('takes the size along', () => {
		expect(hearOrder('ehita suur loss')).toMatchObject({ thing: 'castle', params: { size: 15 } });
		expect(hearOrder('ehita väike torn')).toMatchObject({ params: { height: 5 } });
		expect(hearOrder('ehita torn')).toMatchObject({ params: {} });
	});

	it.each([
		'',
		'räägi mulle lugu',
		'Kopp',
		'ehita midagi',
		'Aitäh, Kopp!',
		'ma tahan lendavat autot'
	])('does not guess: "%s"', (text) => expect(hearOrder(text)).toBeNull());

	it('understands every wish of the recording page and every sentence it reads back', () => {
		for (const [id, text] of Object.entries(et.wishes))
			expect(hearOrder(text), text).toMatchObject(
				['water', 'harvest', 'come'].includes(id) ? { job: id } : { thing: id }
			);
		for (const [robot, lines] of Object.entries(et.sentences))
			for (const [id, text] of Object.entries(lines)) {
				expect(sentenceOf(hearOrder(text)!), text).toBe(`sentences.${robot}.${id}`);
			}
	});
});

it('an AI plan is an order when nothing is built', () => {
	const { plan } = offlineMatch('istuta kolm lille')!;
	expect(orderOf(plan)).toMatchObject({ robot: 'tilk', job: 'plant', thing: 'flower', count: 3 });
	const none = { ...plan, objects: [] };
	expect(orderOf({ ...none, intent: 'explore' })).toMatchObject({ job: 'explore', thing: null });
	expect(orderOf({ ...none, intent: 'transport' })).toMatchObject({ thing: 'blocks' });
	expect(orderOf({ ...none, intent: 'talk' })).toBeNull();
	expect(orderOf({ ...plan, intent: 'approximate' })).toBeNull(); // flowers for a rainbow: a build to say ✔ to
	expect(orderOf(offlineMatch('suur puumaja ja bassein')!.plan)).toBeNull();
	expect(orderOf(offlineMatch('ehita auto')!.plan)).toBeNull();
});

it('knows when the child asks for more than one order can hold', () => {
	const more = (text: string) => wantsMore(text, hearOrder(text)!);
	expect(more('Ehita mulle suur puumaja, kus on bassein ja kolm liumäge')).toBe(true);
	expect(more('ehita kaks torni')).toBe(true);
	expect(more('istuta kolm puud')).toBe(true);
	for (const text of [...Object.values(et.wishes), 'ehita liumäega torn', 'ehita liumägi'])
		expect(more(text), text).toBe(false);
});

it('tells a wish from talk', () => {
	for (const text of ['Ma tahan lendavat autot', 'tee midagi ilusat', 'raketti', 'Ehita draakon'])
		expect(isWish(text), text).toBe(true);
	for (const text of [
		'Tere, Kopp!',
		'Mis su lemmikvärv on?',
		'räägi mulle lugu',
		'miks taevas on sinine'
	])
		expect(isWish(text), text).toBe(false);
});
