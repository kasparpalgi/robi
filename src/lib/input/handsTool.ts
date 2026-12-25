import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { myPlayer } from '#lib/me.ts';
import { GOAL, HANDS, createDuel, winnerOf, type Duel, type Hand, type Thrown } from '#lib/shared/hands.ts'; // prettier-ignore
import type { Hear } from '#lib/shared/together.ts';
import { laid } from '#lib/sim/aside.ts';
import { createRng } from '#lib/sim/rng.ts';
import type { World } from '#lib/sim/world.ts';
import type { Together } from '#lib/together.ts';

// Rock, paper, scissors (shared/hands.ts), against Piilu or a friend on another computer. It is only a card over the
// island, which goes on behind it. The asking and the answer are the same as for a race (raceTool.ts).

const BEAT = 0.7; // seconds for each of "kivi, paber, käärid"
const SHOW = 2.6; // seconds to look at the hands

export function createHandsTool(
	world: World,
	deselect: () => void,
	together?: Together,
	rng = createRng(Date.now())
) {
	let robots: Duel | null = null; // the judge, against the robot
	let thrown: Thrown | null = null; // it has come, and is shown on the count of three
	let left = 0; // seconds until the next step

	function begin(friend: { look: number; color: number } | null) {
		deselect();
		closePanels();
		thrown = robots = null;
		view.hands = {
			two: [{ ...myPlayer(world).avatar }, friend],
			step: 'choose',
			beat: 0,
			n: 0,
			hands: [null, null],
			wins: [0, 0]
		};
	}
	/** A friend is playing, and the server has not seen the last throw yet. */
	const withFriend = () =>
		Boolean(view.hands?.two[1]) && !(thrown ?? view.hands!).wins.includes(GOAL);

	/** "Kivi!", "Paber!", "Käärid!": the fists go up and down. */
	function beat(n: number) {
		view.hands!.beat = n;
		left = BEAT;
		voice.say(`hands.${HANDS[n]}`);
		sfx.tap();
	}
	function show({ hands, wins }: Thrown) {
		Object.assign(view.hands!, { step: 'show', hands, wins });
		left = SHOW;
		const winner = winnerOf(hands);
		if (winner === 0) sfx.win();
		if (winner === 1) sfx.pop();
		if (winner !== null) return;
		sfx.giggle(); // both fall over
		voice.say('hands.tie');
	}
	function over([mine]: [number, number]) {
		view.hands!.step = 'over';
		if (view.hands!.two[1]) voice.say('kopp.handsOver', 'kopp', true);
		else voice.say(mine === GOAL ? 'piilu.handsWon' : 'piilu.handsLost', 'piilu', true);
	}
	function leave() {
		if (withFriend()) void together?.say({ t: 'leave' });
		view.hands = null;
	}
	function hear(msg: Hear) {
		if (msg.t === 'hands') {
			view.waiting = view.invite = null;
			// Good night, or somebody of the family has begun football meanwhile.
			if (view.ending || laid(world)) return void together?.say({ t: 'leave' });
			begin(msg.friend);
			view.rival = 'friend';
			voice.hush();
		}
		if (msg.t === 'thrown' && view.hands?.n === msg.n) {
			thrown = msg;
			view.hands.step = 'count';
			voice.hush();
			beat(0);
		}
		if (msg.t === 'left' && withFriend()) {
			view.hands = null;
			voice.say('kopp.friendLeft', 'kopp', true);
		}
	}

	return {
		hear,
		/** Against Piilu, who chooses by chance and says so. */
		robot() {
			begin(null);
			robots = createDuel([hear, () => {}]);
			voice.hush();
			voice.say('piilu.handsChance', 'piilu', true);
		},
		/** One of the three buttons. */
		choose(hand: Hand) {
			const now = view.hands;
			if (now?.step !== 'choose') return;
			const { n } = now;
			now.step = 'wait';
			now.hands = [hand, null];
			if (robots) {
				robots.choose(1, n, rng.pick(HANDS));
				robots.choose(0, n, hand);
			} else
				void together?.say({ t: 'hand', n, hand }).then((ok) => {
					// It has not arrived: the buttons are back.
					if (!ok && view.hands?.step === 'wait' && view.hands.n === n) view.hands.step = 'choose';
				});
		},
		/** ✖: back to the island. The friend hears that this player has gone. */
		leave,
		/** Once a frame, with the seconds since the last one. */
		frame(dt: number) {
			const now = view.hands;
			if (!now) return;
			if (laid(world)) return leave(); // somebody has begun something for everybody
			if ((now.step !== 'count' && now.step !== 'show') || (left -= dt) > 0) return;
			if (now.step === 'count') {
				if (now.beat < HANDS.length - 1) beat(now.beat + 1);
				else show(thrown!);
			} else if (now.wins.includes(GOAL)) over(now.wins);
			else Object.assign(now, { step: 'choose', n: now.n + 1, hands: [null, null], beat: 0 });
		}
	};
}
