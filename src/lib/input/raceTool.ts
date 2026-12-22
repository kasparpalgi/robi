import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import type { RaceKind } from '#lib/shared/save.ts';
import { apply } from '#lib/sim/commands.ts';
import { GAMES, KINDS } from '#lib/sim/races/index.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';

/** The races against the robots (sim/race.ts): the 🏆 card, its buttons and its sounds. */
export function createRaceTool(world: World, deselect: () => void) {
	/** The card is about one of the races, and its robot says what to do there. */
	function choose(kind: RaceKind) {
		if (!view.challenge) return;
		view.challenge.kind = kind;
		const who = GAMES[kind].rival;
		voice.say(`${who}.raceGoal`, who, true);
	}
	return {
		/** 🏆: a picture of every race and the stars won. It begins with the one that has the fewest. */
		open() {
			const open = view.challenge;
			apply(world, { t: 'leaveRace' }); // the last one may still be on show
			closePanels();
			if (open) return;
			deselect();
			const won = { tower: 0, carrots: 0, chest: 0 };
			for (const k of KINDS) won[k] = world.challenge[k].won;
			const kind = KINDS.reduce((a, b) => (won[b] < won[a] ? b : a));
			view.challenge = { kind, won };
			choose(kind);
		},
		choose,
		/** ▶ on the card, or 🔁. */
		start(kind: RaceKind) {
			if (!apply(world, { t: 'startRace', kind, level: view.raceLevel }).ok) return sfx.nope();
			closePanels();
			voice.hush(); // the countdown starts now
		},
		/** ✖: back to the island. */
		leave() {
			apply(world, { t: 'leaveRace' });
			closePanels();
		},
		/** The sounds of a race. Only what the child itself takes and brings makes one. */
		heard(e: GameEvent) {
			if (e.t === 'raceCount') {
				voice.say(`count.${e.left}`);
				if (e.left) sfx.tap();
				else sfx.go();
			}
			if (e.t === 'racePick' && e.lane === 0) sfx.pop();
			if (e.t === 'racePlace' && e.lane === 0) sfx.plop();
			if (e.t === 'robotSays' && e.line.endsWith('.raceWon')) sfx.win();
		}
	};
}
