import { describe, expect, it } from 'vitest';
import { LOCK_MS, MAX_TRIES, SESSION_MS, checkPin, createAuth, hashPin, validPin } from './auth.ts';

describe('parent PIN', () => {
	it('accepts only 4–6 digits and hashes with a salt', () => {
		expect(['1234', '123456'].every(validPin)).toBe(true);
		expect(['123', '1234567', 'abcd', '12 4'].some(validPin)).toBe(false);
		const [a, b] = [hashPin('1234'), hashPin('1234')];
		expect(a).not.toBe(b);
		expect(checkPin('1234', a)).toBe(true);
		expect(checkPin('1235', a)).toBe(false);
		expect(checkPin('1234', 'broken')).toBe(false);
	});

	it('locks for 5 minutes after five wrong tries, then lets the right PIN in', () => {
		let t = 0;
		const auth = createAuth(() => t);
		const hash = hashPin('4321');
		for (let i = 0; i < MAX_TRIES; i++) expect(auth.login('0000', hash)).toBeNull();
		expect(auth.lockedFor()).toBe(LOCK_MS / 1000);
		expect(auth.login('4321', hash)).toBeNull(); // right PIN, still locked
		t = LOCK_MS + 1;
		expect(auth.lockedFor()).toBe(0);
		expect(auth.login('4321', hash)).toEqual(expect.any(String));
	});

	it('keeps a session for an hour and can close it', () => {
		let t = 0;
		const auth = createAuth(() => t);
		const token = auth.open();
		expect(auth.valid(token)).toBe(true);
		expect(auth.valid('nope')).toBe(false);
		expect(auth.valid(undefined)).toBe(false);
		t = SESSION_MS + 1;
		expect(auth.valid(token)).toBe(false);
		const again = auth.open();
		auth.close(again);
		expect(auth.valid(again)).toBe(false);
	});
});
