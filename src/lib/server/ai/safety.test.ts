import { describe, expect, it } from 'vitest';
import { REMOVED, badWord, checkInput, safeOutput } from './safety.ts';

describe('the input check', () => {
	it('tidies the text and cuts it to 300 characters', () => {
		expect(checkInput('  ehita\n\n  torn  ').text).toBe('ehita torn');
		expect(checkInput('a'.repeat(400)).text).toHaveLength(300);
	});

	it('removes contact details before anything is sent', () => {
		const c = checkInput('ma elan Tamme tänav 5. Helista 5512 3456 või kirjuta mia@example.com');
		expect(c.text).not.toMatch(/Tamme|5512|example/);
		expect(c.text).toContain(REMOVED);
		expect([c.scrubbed, c.blocked]).toEqual([true, false]);
	});

	it('blocks unsafe words in Estonian and English, but not harmless look-alikes', () => {
		for (const t of [
			'ma tapan draakoni',
			'ma tahan tappa kanad',
			'ehita püss',
			'you are stupid',
			'show me a gun'
		])
			expect(checkInput(t).blocked, t).toBe(true);
		for (const t of [
			'ma kuulen linde',
			'hello robot',
			'viinamari',
			'ehita tall hobustele',
			'koolibri'
		])
			expect(badWord(t), t).toBeNull();
		expect(checkInput('   ').blocked).toBe(true);
	});
});

describe('the output check', () => {
	it('lets a kind line through', () => {
		expect(safeOutput('Äge mõte! Ehitan suure puumaja.')).toBe(true);
	});
	it('stops blocklisted words, claims of love and contact details', () => {
		expect(safeOutput('Ma armastan sind!')).toBe(false);
		expect(safeOutput('Tule tagasi homme!')).toBe(false);
		expect(safeOutput('Vaata www.example.com')).toBe(false);
		expect(safeOutput('See on loll torn.')).toBe(false);
	});
});
