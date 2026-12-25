import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { act } from '#lib/me.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';

const NEAR = 1.7; // blocks: a tap this close to the ball is for the ball. It rolls, and fingers are small

/** Football (sim/match/): its buttons, taps and sounds. Everybody on the island plays. */
export function createMatchTool(world: World, deselect: () => void) {
	const kick = () => act(world, { t: 'kick' });
	return {
		/** ▶ on the card, or 🔁. */
		start() {
			voice.hush(); // Kopp calls everybody now
			act(world, { t: 'startMatch' }, ({ ok }) => {
				if (!ok) sfx.nope();
				closePanels();
			});
		},
		/** ✖ */
		leave: () => act(world, { t: 'leaveMatch' }),
		kick,
		/** A tap on the ball kicks it, and one on the grass walks there. */
		tap(at: Vec3 | null) {
			const { match } = world;
			if (!at || !match) return;
			const [x, , z] = match.ball.pos;
			if (match.step === 'play' && Math.hypot(at[0] + 0.5 - x, at[2] + 0.5 - z) < NEAR) kick();
			else act(world, { t: 'walkTo', at });
		},
		heard(e: GameEvent) {
			if (e.t === 'raceCount' && world.match && e.left === 3) {
				// Perhaps somebody else has begun it: what was open here waits.
				deselect();
				closePanels();
			}
			if (e.t === 'kicked') sfx.kick();
			if (e.t === 'ballHit') sfx.thud();
			if (e.t === 'goal') sfx.win();
		}
	};
}
