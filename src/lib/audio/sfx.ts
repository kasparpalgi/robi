// Tiny sounds made with the Web Audio API. Only Jassu's bark is a recording (static/sounds/README.md).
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

let motor: { low: OscillatorNode; high: OscillatorNode; amp: GainNode } | undefined;

/** The motor of a speedboat or a rally car, higher the faster it goes (0..1). Null turns it off. */
function hum(power: number | null) {
	try {
		if (power === null) {
			if (!ctx || !motor) return;
			const { low, high, amp } = motor;
			motor = undefined;
			amp.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
			for (const osc of [low, high]) osc.stop(ctx.currentTime + 0.5);
			return;
		}
		ctx ??= new AudioContext();
		if (!motor) {
			const [low, high, amp, soft] = [
				ctx.createOscillator(),
				ctx.createOscillator(),
				ctx.createGain(),
				ctx.createBiquadFilter()
			];
			low.type = high.type = 'sawtooth';
			soft.frequency.value = 480; // takes the edge off
			amp.gain.value = 0;
			for (const osc of [low, high]) osc.connect(soft);
			soft.connect(amp).connect(ctx.destination);
			low.start();
			high.start();
			motor = { low, high, amp };
		}
		const t = ctx.currentTime;
		motor.low.frequency.setTargetAtTime(38 + 62 * power, t, 0.12);
		motor.high.frequency.setTargetAtTime(57.5 + 95 * power, t, 0.12);
		motor.amp.gain.cancelScheduledValues(t);
		motor.amp.gain.setTargetAtTime(0.025 + 0.035 * power, t, 0.1); // under the voices
		motor.amp.gain.setTargetAtTime(0, t + 0.4, 0.1); // quiet by itself when the page is hidden, or gone
	} catch {
		// No audio device: stay quiet.
	}
}

export const sfx = {
	motor: hum,
	plop: () => blip(300, 600, 0.12),
	pop: () => blip(700, 200, 0.1, 'triangle'),
	tap: () => blip(400 + Math.random() * 300, 900, 0.14, 'triangle', 0.12),
	nope: () => blip(200, 120, 0.18, 'square', 0.05),
	giggle: () =>
		[700, 880, 760, 940].forEach((f, i) =>
			setTimeout(() => blip(f, f * 1.25, 0.09, 'triangle', 0.1), i * 90)
		),
	bark: () =>
		[0, 420].forEach((ms) =>
			setTimeout(() => {
				const bark = new Audio('/sounds/bark.ogg');
				bark.volume = 0.5;
				bark.play().catch(() => {}); // not allowed before the first tap
			}, ms)
		),
	splash: () => blip(900, 120, 0.4, 'triangle', 0.1),
	// The adventure (input/questTool.ts): water, a star, the king's hop and his landing.
	squirt: () => blip(1500 + Math.random() * 500, 500, 0.09, 'triangle', 0.05),
	star: () => [880, 1320, 1760].forEach((f, i) => setTimeout(() => blip(f, f, 0.16), i * 70)),
	splat: () => (blip(170, 45, 0.35, 'square', 0.08), blip(700, 90, 0.3, 'triangle', 0.12)),
	// The rally: the arrows, the soft ground, the hump, a cone and 📯.
	push: () => blip(260, 1500, 0.45, 'sawtooth', 0.05),
	mud: () => blip(220, 60, 0.3, 'square', 0.06),
	ice: () => blip(1900, 900, 0.4, 'sine', 0.06),
	sand: () => blip(320, 110, 0.35, 'sawtooth', 0.04),
	jump: () => blip(280, 760, 0.4, 'triangle', 0.14),
	cone: () => blip(520, 180, 0.12, 'square', 0.07),
	horn: () =>
		[0, 170].forEach((ms) =>
			setTimeout(() => [392, 494].forEach((f) => blip(f, f, ms ? 0.4 : 0.14, 'sawtooth', 0.07)), ms)
		),
	// Football: a kick, and the ball against a wall.
	kick: () => blip(190, 60, 0.13, 'triangle', 0.3),
	thud: () => blip(130, 70, 0.08, 'sine', 0.12),
	go: () => blip(500, 1200, 0.35, 'triangle', 0.18),
	win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.3), i * 130)),
	rewind: () => blip(900, 300, 0.25, 'sawtooth', 0.06)
};
