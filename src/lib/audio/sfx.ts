// Tiny sounds made with the Web Audio API, so there are no sound files to license or load.
let ctx: AudioContext | undefined;

function blip(
	from: number,
	to: number,
	length: number,
	type: OscillatorType = 'sine',
	gain = 0.15
) {
	try {
		ctx ??= new AudioContext();
		const t = ctx.currentTime;
		const osc = ctx.createOscillator();
		const amp = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(from, t);
		osc.frequency.exponentialRampToValueAtTime(to, t + length);
		amp.gain.setValueAtTime(gain, t);
		amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
		osc.connect(amp).connect(ctx.destination);
		osc.start(t);
		osc.stop(t + length);
	} catch {
		// No audio device, or the browser has not allowed sound yet: stay quiet.
	}
}

export const sfx = {
	plop: () => blip(300, 600, 0.12),
	pop: () => blip(700, 200, 0.1, 'triangle'),
	tap: () => blip(400 + Math.random() * 300, 900, 0.14, 'triangle', 0.12),
	nope: () => blip(200, 120, 0.18, 'square', 0.05),
	giggle: () =>
		[700, 880, 760, 940].forEach((f, i) =>
			setTimeout(() => blip(f, f * 1.25, 0.09, 'triangle', 0.1), i * 90)
		),
	bark: () =>
		[0, 220].forEach((ms) => setTimeout(() => blip(320, 110, 0.13, 'sawtooth', 0.12), ms)),
	splash: () => blip(900, 120, 0.4, 'triangle', 0.1),
	go: () => blip(500, 1200, 0.35, 'triangle', 0.18),
	win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.3), i * 130)),
	rewind: () => blip(900, 300, 0.25, 'sawtooth', 0.06)
};
