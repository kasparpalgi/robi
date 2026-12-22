import { createEar } from './ear.ts';
import { MAX_SECONDS, RATE, toWav } from '#lib/shared/wav.ts';

// The microphone, open only while the child holds the button (or says one wish, on the recording page). The
// browser gives it to a page on https or on localhost only: on plain http from another machine, `canListen` is false.

const SHORTEST = 0.4; // seconds: less than this was a tap, not a word

export const canListen = () => Boolean(navigator.mediaDevices?.getUserMedia);

export interface Listening {
	/** Lets the microphone go. The recording as WAV, or null when it was too short to hold a word. */
	stop(): Promise<Blob | null>;
}

const openMic = () =>
	navigator.mediaDevices.getUserMedia({
		audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }
	});

/** Records the open microphone. `stop` lets it go and gives the recording, from `from` seconds on. */
function record(stream: MediaStream) {
	const recorder = new MediaRecorder(stream);
	const parts: Blob[] = [];
	recorder.ondataavailable = (e) => parts.push(e.data);
	const ended = new Promise<void>((done) => (recorder.onstop = () => done()));
	recorder.start();
	return async (from?: number) => {
		if (recorder.state !== 'inactive') recorder.stop();
		await ended;
		stream.getTracks().forEach((t) => t.stop());
		return convert(new Blob(parts, { type: recorder.mimeType }), from);
	};
}

/** Starts recording; `full` is called when the longest recording is reached. Throws without a microphone. */
export async function listen(full: () => void): Promise<Listening> {
	const stop = record(await openMic());
	const timer = setTimeout(full, MAX_SECONDS * 1000);
	return {
		stop() {
			clearTimeout(timer);
			return stop(0);
		}
	};
}

const BEFORE = 0.4; // seconds kept before the first word, so that its start is not cut off

/**
 * Opens the microphone, waits for `ready` (the words that ask the child to speak), then for the child to speak
 * and finish. `enough` ends it by hand. Null when nobody spoke. Throws without a microphone.
 */
export async function listenForWords(
	ready: () => Promise<void>,
	enough: AbortSignal
): Promise<Blob | null> {
	const stream = await openMic(); // first, so that the browser's question comes before `ready`
	await ready();
	const stop = record(stream);
	const context = new AudioContext();
	const meter = context.createAnalyser();
	context.createMediaStreamSource(stream).connect(meter);
	const wave = new Float32Array(meter.fftSize);
	const ear = createEar();
	const start = performance.now();
	await new Promise<void>((done) => {
		const timer = setInterval(() => {
			meter.getFloatTimeDomainData(wave);
			const level = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
			if (!enough.aborted && !ear.hear(level, performance.now() - start)) return;
			clearInterval(timer);
			done();
		}, 50);
	});
	void context.close();
	if (ear.started !== null) return stop(Math.max(0, ear.started / 1000 - BEFORE));
	const all = await stop(); // ended by hand: the child may have been too quiet for the ear
	return enough.aborted ? all : null;
}

/** Whatever the browser recorded (WebM, MP4…) → 16 kHz mono WAV: from `from` seconds on, or else the last seconds. */
async function convert(recorded: Blob, from?: number): Promise<Blob | null> {
	if (!recorded.size) return null;
	// An offline context decodes to its own rate and needs no sound device.
	const audio = await new OfflineAudioContext(1, 1, RATE)
		.decodeAudioData(await recorded.arrayBuffer())
		.catch(() => null);
	if (!audio || audio.duration < SHORTEST) return null;
	const all = audio.getChannelData(0);
	const max = MAX_SECONDS * RATE;
	const start = from === undefined ? Math.max(0, all.length - max) : Math.round(from * RATE);
	const samples = all.subarray(start, start + max);
	return new Blob([toWav(samples)], { type: 'audio/wav' });
}
