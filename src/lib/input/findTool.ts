import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { act, myPlayer } from '#lib/me.ts';
import type { Hear } from '#lib/shared/together.ts';
import type { World } from '#lib/sim/world.ts';
import type { Together } from '#lib/together.ts';

// "Loe ja leia" with somebody on another computer (sim/find.ts, server/find.ts): one reads a word and says it, the other
// taps the thing. The asking and the answer are the same as for a race (raceTool.ts).

const CHEER = 2.5; // seconds, before the next word

export function createFindTool(world: World, deselect: () => void, together?: Together) {
	let finds = false; // this player looks for the thing now
	let later: { left: number; go: () => void } | null = null; // what comes after the cheering

	/** The word number `n` begins with `go`. Before it both cheer for the last one. */
	function next(n: number, go: () => void) {
		if (!view.find) return;
		Object.assign(view.find, { n, help: null, word: null, cheer: n > 0 });
		finds = false;
		if (!n) return go();
		sfx.win();
		later = { left: CHEER, go };
	}
	function stop() {
		later = null;
		finds = false;
		act(world, { t: 'leaveFind' });
	}

	return {
		hear(msg: Hear) {
			if (msg.t === 'find') {
				if (view.ending) return void together?.say({ t: 'leave' }); // good night
				deselect();
				closePanels();
				view.waiting = view.invite = null;
				view.rival = 'friend';
				act(world, { t: 'startFind' });
				voice.hush(); // what to do comes now
				const { look, color } = msg.friend;
				view.find = {
					two: [{ ...myPlayer(world).avatar }, { look, color }],
					n: 0,
					word: null,
					help: null,
					cheer: false,
					over: null
				};
			}
			if (msg.t === 'fewLetters') {
				view.waiting = view.invite = null;
				voice.say('kopp.moreLetters', 'kopp', true);
			}
			if (msg.t === 'read')
				next(msg.n, () => {
					act(world, { t: 'findThings', defs: [] });
					view.find!.word = msg.word;
					if (msg.n < 2) voice.say('kopp.readIt', 'kopp', true); // the first time only
				});
			if (msg.t === 'seek')
				next(msg.n, () => {
					act(world, { t: 'findThings', defs: msg.things });
					finds = true;
					if (msg.n < 2) voice.say('kopp.findIt', 'kopp', true);
				});
			if (msg.t === 'wrong') {
				sfx.giggle();
				const { help } = msg;
				const thing = [...world.objects.values()].find(
					(o) => o.id.startsWith('find-') && o.defId === help?.def
				);
				if (view.find && help && thing) view.find.help = { id: thing.id, letter: help.letter };
			}
			if (msg.t === 'foundAll')
				next(view.find ? view.find.n + 1 : 0, () => {
					stop();
					view.find!.over = msg.things;
					voice.say('kopp.foundAll', 'kopp', true);
				});
			if (msg.t === 'left' && world.find) {
				stop();
				view.find = null;
				voice.say('kopp.friendLeft', 'kopp', true);
			}
		},
		/** The finder taps a thing: the server knows whether it is the right one. */
		tap(id: string) {
			const thing = world.objects.get(id);
			if (!finds || !view.find || !thing) return;
			act(world, { t: 'findTap', id });
			void together?.say({ t: 'tap', n: view.find.n, def: thing.defId });
		},
		/** ✖: back to the island. The other one hears that this player has gone. */
		leave() {
			if (world.find) void together?.say({ t: 'leave' });
			stop();
			view.find = null;
		},
		/** Once a frame, with the seconds since the last one. */
		frame(dt: number) {
			if (!later || (later.left -= dt) > 0) return;
			const { go } = later;
			later = null;
			if (!view.find) return;
			view.find.cheer = false;
			go();
		}
	};
}
