import type { Done } from '#lib/me.ts';
import type { Ask } from '#lib/shared/orders.ts';
import type { Say } from '#lib/shared/together.ts';
import type { Command, Result } from '#lib/sim/commands.ts';
import { TICK_SECONDS } from '#lib/sim/tick.ts';

// What this page asks for on a shared island (shared-island.ts): its commands on their way to the server, until they are
// carried out here in their place among everybody's.

const STEER = 2; // ticks between two words about where the stick points
const MOST = 200; // commands at most in one message

type Steer = Extract<Command, { t: 'steer' }>;
export const STOP: Steer = { t: 'steer', x: 0, z: 0, jump: false };
const newStick = () => ({ steer: STOP, ago: 0 }); // what was said last, and how many ticks ago

/** `say` tells the server something, and is true when it has arrived. `talks`: is there anybody to tell now? */
export function createAsks(
	say: (msg: Say) => Promise<boolean>,
	talks: () => boolean,
	busy: () => boolean
) {
	let n = 0; // the commands so far
	let told = 0; // the last one that the server has got
	let telling = false;
	let pending: (Ask & { done: Done })[] = []; // the ones not carried out yet
	let hash: { at: number; hash: string } | undefined;
	const sticks = [newStick(), newStick()]; // this player's, and that of the second one at this computer

	/** Sends what the server has not got yet, or just that this page is there. One message at a time, so they come in order. */
	async function tell() {
		if (telling || !talks()) return;
		telling = true;
		const asks = pending.filter((p) => p.n > told).slice(0, MOST);
		const sent = hash;
		const ok = await say({
			t: 'here',
			busy: busy(),
			asks: asks.map(({ n, cmd, mate }) => ({ n, cmd, mate })),
			hash
		});
		telling = false;
		if (!ok) return; // the next beat tries again
		told = asks.at(-1)?.n ?? told;
		if (hash === sent) hash = undefined;
		if (pending.some((p) => p.n > told)) void tell();
	}

	/** Held keys give a command each frame: only the news goes out, and turning not more than ten times a second. */
	function isNews(cmd: Steer, stick: ReturnType<typeof newStick>): boolean {
		const { x, z, jump } = stick.steer;
		const starts = !(x || z) !== !(cmd.x || cmd.z) || (cmd.jump && !jump);
		const turns = cmd.jump || Math.abs(cmd.x - x) + Math.abs(cmd.z - z) > 0.02;
		if (!starts && !(turns && stick.ago >= STEER)) return false;
		Object.assign(stick, { steer: cmd, ago: 0 });
		return true;
	}

	const still = () => sticks.forEach((s) => (s.steer = STOP));

	return {
		tell,
		/** Sends a command. Returns its number, or null when it says nothing new. */
		add(cmd: Command, done: Done, mate?: true): number | null {
			if (cmd.t === 'steer' && !isNews(cmd, sticks[mate ? 1 : 0])) return null;
			pending.push({ n: ++n, cmd, done, mate });
			void tell();
			return n;
		},
		/** The command `n` has been carried out. */
		heard(n: number, result: Result) {
			while (pending.length && pending[0].n <= n) {
				const own = pending.shift()!;
				if (own.n === n) own.done(result);
			}
		},
		/** Tells the server the hash of the world with the next word. */
		check: (at: number, of: string) => void (hash = { at, hash: of }),
		/** On an island that has just come: nothing is said about it yet. */
		fresh: () => ((hash = undefined), still()),
		/** What was on its way is not asked for any more. */
		drop() {
			still();
			return pending.splice(0);
		},
		pass: (dt: number) => sticks.forEach((s) => (s.ago += dt / TICK_SECONDS))
	};
}
