import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { apply } from '#lib/sim/commands.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';

/** The race against Kopp (sim/race.ts): the 🏆 card, its buttons and its sounds. */
export function createRaceTool(world: World, deselect: () => void) {
	return {
		/** 🏆: the card with the goal and the stars. Kopp says what to do. */
		open() {
			const open = view.challenge;
			closePanels();
			if (open) return;
			deselect();
			const { level, won } = world.challenge;
			view.challenge = { level, won };
			voice.say('kopp.raceGoal', 'kopp', true);
		},
		/** A star on the card, or 🔁. */
		start(level: number) {
			if (!apply(world, { t: 'startRace', level }).ok) {
				sfx.nope();
				return voice.say('kopp.raceClosed', 'kopp', true);
			}
			closePanels();
			voice.hush(); // the countdown starts now
		},
		/** ✖: back to the island. */
		leave() {
			apply(world, { t: 'leaveRace' });
			closePanels();
		},
		/** The sounds of a race. Only the child's own blocks make one. */
		heard(e: GameEvent) {
			if (e.t === 'raceCount') {
				voice.say(`count.${e.left}`);
				if (e.left) sfx.tap();
				else sfx.go();
			}
			if (e.t === 'racePick' && e.lane === 0) sfx.pop();
			if (e.t === 'racePlace' && e.lane === 0) sfx.plop();
			if (e.t === 'robotSays' && e.line === 'kopp.raceWon') sfx.win();
		}
	};
}
