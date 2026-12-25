import { describe, expect, it } from 'vitest';
import { guestMay, linksOf, roleOf } from './gate.ts';

const keys = { FAMILY_KEY: 'f'.repeat(32), GUEST_KEY: 'g'.repeat(32) };

describe('the gate', () => {
	it('is open on the home network, where there is no key', () => {
		expect(roleOf(undefined, {})).toBe('family');
		expect(linksOf({})).toBeNull();
	});

	it('knows the family and the guests by their key, and nobody else', () => {
		expect(roleOf(keys.FAMILY_KEY, keys)).toBe('family');
		expect(roleOf(keys.GUEST_KEY, keys)).toBe('guest');
		for (const key of [undefined, '', 'x', 'x'.repeat(32), keys.FAMILY_KEY + 'f'])
			expect(roleOf(key, keys)).toBeNull();
		// No key for guests, or one that could be guessed, lets nobody in.
		expect(roleOf('', { FAMILY_KEY: keys.FAMILY_KEY })).toBeNull();
		expect(roleOf('1234', { FAMILY_KEY: '1234', GUEST_KEY: '1234' })).toBeNull();
	});

	it('gives the parent the links to this game, or to the one on the internet', () => {
		const there = { FAMILY_LINK: 'https://there/tere/f', GUEST_LINK: 'https://there/tere/g' };
		expect(linksOf({ ...keys, ...there })).toEqual({
			family: `/tere/${keys.FAMILY_KEY}`,
			guest: `/tere/${keys.GUEST_KEY}`
		});
		expect(linksOf(there)).toEqual({ family: there.FAMILY_LINK, guest: there.GUEST_LINK });
	});

	it('a guest sees the island and races, and nothing else', () => {
		for (const [method, path] of [
			['GET', '/'],
			['HEAD', '/'],
			['GET', '/_app/version.json'],
			['GET', '/api/play'],
			['GET', '/api/world'],
			['GET', '/api/together'],
			['POST', '/api/together']
		])
			expect(guestMay(method, path), path).toBe(true);
		for (const [method, path] of [
			['PUT', '/api/world'],
			['POST', '/api/world'],
			['GET', '/api/world/snapshots'],
			['POST', '/api/play'],
			['POST', '/api/ai/plan'],
			['POST', '/api/ai/talk'],
			['GET', '/api/learning'],
			['GET', '/api/tts'],
			['POST', '/api/stt'],
			['GET', '/vanem'],
			['POST', '/vanem'],
			['GET', '/%76anem'],
			['GET', '/vanem/haal'],
			['GET', '/api/parent/export']
		])
			expect(guestMay(method, path), `${method} ${path}`).toBe(false);
	});
});
