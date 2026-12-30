import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { actionOf } from '#lib/input/action.ts';
import { NOTHING, type Hold, type Keys } from '#lib/input/keys.ts';
import { readPads, type Pad } from '#lib/input/pads.ts';
import { steerCommand } from '#lib/input/steer.ts';
import { act, me, myMate, myPlayer } from '#lib/me.ts';
import { nameOf } from '#lib/names.ts';
import { aside, laid, onField } from '#lib/sim/aside.ts';
import type { Player, World } from '#lib/sim/world.ts';
import { mateOf } from '#lib/sim/players.ts';

// Two at one computer (doc/plan/10-together.md, row 5): the child has the arrow keys, the grown-up always the left side of the
// keyboard, and each may have a controller. 👥 brings the second one and sends them away again, and so does a press of A on
// a second controller. They share one picture, so neither can walk out of it.

export const LEASH = 22; // blocks between the two
const LOST = 28; // so far away only by a tap or a car: the second one is brought back
const HELP = 12; // seconds that the keys are shown

/** Keys and a controller together. */
const both = (a: Hold, b: Hold = NOTHING): Hold => ({
	x: a.x + b.x,
	y: a.y + b.y,
	jump: a.jump || b.jump,
	hand: a.hand || b.hand
});

/** Another figure and colour than anybody here has, and than any child of the family. */
export function mateFace(world: World): Player['avatar'] {
	const { look, color } = myPlayer(world).avatar;
	const taken = new Set([...world.players.values()].map((p) => p.avatar.color));
	for (let i = 1; i < 8; i++) {
		const face = { look: (look + 1 + (i % 5)) % 6, color: (color + 3 * i) % 8 };
		if (!taken.has(face.color) && !nameOf(face.look, face.color)) return face;
	}
	return { look: (look + 1) % 6, color: (color + 3) % 8 };
}

/** The steer command of one of the two, without the part of it that leads out of the picture. A race, football and tag have a picture of their own. */
export function inPicture<T extends { x: number; z: number }>(
	world: World,
	cmd: T,
	own: Player,
	other: Player | undefined
): T {
	if (!other || aside(world) || onField(world)) return cmd;
	const [dx, dz] = [own.pos[0] - other.pos[0], own.pos[2] - other.pos[2]];
	const far = Math.hypot(dx, dz);
	const out = far > LEASH ? (cmd.x * dx + cmd.z * dz) / far : 0;
	return out > 0 ? { ...cmd, x: cmd.x - (out * dx) / far, z: cmd.z - (out * dz) / far } : cmd;
}

export function createPair(world: World, keys: Keys, off: () => boolean) {
	let face: Player['avatar'] | null = null; // of the second one, while two play
	let asked = false; // the island has been asked for them, and has not answered yet
	let steering = false;
	let help = 0;
	const hands = [false, false]; // ✋ was held in the last frame
	let ready = false; // A on the second controller was

	const bring = (to: Player['avatar'] | null) => {
		asked = true;
		act(world, { t: 'pair', face: to }, () => (asked = false));
	};
	function toggle() {
		if (world.intro || view.visitor || laid(world) || aside(world)) return sfx.nope();
		face = face ? null : mateFace(world);
		view.pair = face !== null;
		view.rival = face ? 'mate' : 'robot'; // the races are against each other now
		view.stars = view.raceLevel;
		help = face ? HELP : 0;
		view.pairHelp = face !== null;
		bring(face);
		closePanels();
		if (face) voice.say('kopp.pair', 'kopp', true);
	}
	const press = (i: 0 | 1, held: boolean) => {
		const news = held && !hands[i];
		hands[i] = held;
		const cmd = news && actionOf(world, i ? mateOf(me) : me);
		if (cmd) act(world, cmd, undefined, i ? true : undefined);
	};

	return {
		toggle,
		/** Once a frame: who holds what. Steers the second one, and says what the first holds and where the camera turns. */
		frame(dt: number, forward: readonly [number, number]): { mine: Hold; look: Pad['look'] } {
			const pads = off() ? [] : readPads();
			const calls = pads[1]?.jump ?? false;
			if (calls && !ready && !face && !world.intro) toggle();
			ready = calls;
			if (world.race?.step === 'run') help = Math.min(help, dt); // out of the way of the course
			if (help > 0 && (help -= dt) <= 0) view.pairHelp = false;
			const mine = both(keys.right(), pads[0]);
			const turns = pads.map((p) => p.look).find((l) => l.x || l.y);
			press(0, mine.hand);
			if (!face) return { mine, look: turns ?? keys.left() };
			const mate = myMate(world);
			const far = mate ? Math.hypot(...mate.pos.map((v, i) => v - myPlayer(world).pos[i])) : LOST;
			if (far >= LOST && !asked && !laid(world) && !aside(world)) bring(face);
			if (mate) {
				const theirs = both(keys.left(), pads[1]);
				const cmd = steerCommand(theirs, NOTHING, forward);
				const active = cmd.x !== 0 || cmd.z !== 0 || cmd.jump;
				if (active || steering)
					act(world, inPicture(world, cmd, mate, myPlayer(world)), undefined, true);
				steering = active;
				press(1, theirs.hand);
			}
			return { mine, look: turns ?? { x: 0, y: 0 } };
		}
	};
}
