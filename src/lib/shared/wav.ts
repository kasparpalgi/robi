// The one sound format of the game's speech recognition: WAV, 16 kHz, mono, 16 bits. The browser makes
// it (input/mic.ts), because every provider takes it.

export const RATE = 16_000;
export const MAX_SECONDS = 8;
const HEADER = 44;
/** The biggest recording the server takes: a second more than the browser records. */
export const MAX_BYTES = HEADER + RATE * 2 * (MAX_SECONDS + 1);

/** Samples from -1 to 1 as a WAV file. */
export function toWav(samples: Float32Array): Uint8Array<ArrayBuffer> {
	const bytes = new Uint8Array(HEADER + samples.length * 2);
	const v = new DataView(bytes.buffer);
	const text = (at: number, s: string) => bytes.set(new TextEncoder().encode(s), at);
	text(0, 'RIFF');
	v.setUint32(4, bytes.length - 8, true);
	text(8, 'WAVEfmt ');
	v.setUint32(16, 16, true);
	v.setUint16(20, 1, true); // PCM
	v.setUint16(22, 1, true); // mono
	v.setUint32(24, RATE, true);
	v.setUint32(28, RATE * 2, true);
	v.setUint16(32, 2, true);
	v.setUint16(34, 16, true);
	text(36, 'data');
	v.setUint32(40, samples.length * 2, true);
	samples.forEach((s, i) =>
		v.setInt16(HEADER + i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 0x7fff), true)
	);
	return bytes;
}

/** How long a recording is in seconds, or null when it is not the format above. */
export function secondsOf(bytes: Uint8Array): number | null {
	if (bytes.length <= HEADER || bytes.length > MAX_BYTES) return null;
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const text = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
	const ok =
		text(0) === 'RIFF' &&
		text(8) === 'WAVE' &&
		v.getUint16(20, true) === 1 &&
		v.getUint16(22, true) === 1 &&
		v.getUint32(24, true) === RATE &&
		v.getUint16(34, true) === 16;
	return ok ? (bytes.length - HEADER) / (RATE * 2) : null;
}
