import { expect, it } from 'vitest';
import { MAX_BYTES, RATE, secondsOf, toWav } from './wav.ts';

it('makes a WAV of the right length and reads it back', () => {
	const wav = toWav(new Float32Array(RATE * 2).fill(0.5));
	expect(secondsOf(wav)).toBe(2);
	expect(new DataView(wav.buffer).getInt16(44, true)).toBe(Math.round(0.5 * 0x7fff));
	expect(secondsOf(Buffer.from(wav))).toBe(2); // a Node buffer has an offset of its own
});

it('refuses what is not a short 16 kHz WAV', () => {
	expect(secondsOf(new Uint8Array())).toBeNull();
	expect(secondsOf(new Uint8Array(1000))).toBeNull();
	expect(secondsOf(toWav(new Float32Array(MAX_BYTES / 2)))).toBeNull();
	const fast = toWav(new Float32Array(RATE));
	new DataView(fast.buffer).setUint32(24, 44_100, true);
	expect(secondsOf(fast)).toBeNull();
});
