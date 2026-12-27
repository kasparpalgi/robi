import { expect, it } from 'vitest';
import { knowNames, nameOf } from './names.ts';

it('knows a child by the face, in capitals', () => {
	knowNames([
		{ look: 2, color: 5, name: 'Õie' },
		{ look: 1, color: 2, name: '' }
	]);
	expect(nameOf(2, 5)).toBe('ÕIE');
	expect(nameOf(1, 2)).toBe('');
	expect(nameOf(0, 0)).toBe('');
	knowNames([]);
	expect(nameOf(2, 5)).toBe('');
});
