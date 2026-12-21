import { MAX_SECONDS, RATE, toWav } from '#lib/shared/wav.ts';

// The microphone, open only while the child holds the button. The browser gives it to a page on https
// or on localhost only: on plain http from another machine, `canListen` is false.

const SHORTEST = 0.4; // seconds: less than this was a tap, not a word

export const canListen = () => Boolean(navigator.mediaDevices?.getUserMedia);

export interface Listening {
	/** Lets the microphone go. The recording as WAV, or null when it was too short to hold a word. */
	stop(): Promise<Blob | null>;
}

/** Starts recording; `full` is called when the longest recording is reached. Throws without a microphone. */
export async function listen(full: () => void): Promise<Listening> {
	const stream = await navigator.mediaDevices.getUserMedia({
		audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }
	});
	const recorder = new MediaRecorder(stream);
	const parts: Blob[] = [];
	recorder.ondataavailable = (e) => parts.push(e.data);
	const ended = new Promise<void>((done) => (recorder.onstop = () => done()));
	recorder.start();
	const timer = setTimeout(full, MAX_SECONDS * 1000);
	return {
		async stop() {
			clearTimeout(timer);
			if (recorder.state !== 'inactive') recorder.stop();
			await ended;
			stream.getTracks().forEach((t) => t.stop());
			return convert(new Blob(parts, { type: recorder.mimeType }));
		}
	};
}

/** Whatever the browser recorded (WebM, MP4…) → 16 kHz mono WAV. */
async function convert(recorded: Blob): Promise<Blob | null> {
	if (!recorded.size) return null;
	// An offline context decodes to its own rate and needs no sound device.
	const audio = await new OfflineAudioContext(1, 1, RATE)
		.decodeAudioData(await recorded.arrayBuffer())
		.catch(() => null);
	if (!audio || audio.duration < SHORTEST) return null;
	const samples = audio.getChannelData(0).subarray(0, MAX_SECONDS * RATE);
	return new Blob([toWav(samples)], { type: 'audio/wav' });
}
