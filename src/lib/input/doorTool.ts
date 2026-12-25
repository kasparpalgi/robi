import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { myPlayer } from '#lib/me.ts';
import type { Hear } from '#lib/shared/together.ts';
import type { World } from '#lib/sim/world.ts';
import type { Together } from '#lib/together.ts';

/** A guest asks to play on the child's island, and the child lets them in or not (server/door.ts, ui/DoorCard.svelte). */
export function createDoorTool(world: World, together?: Together) {
	return {
		hear(msg: Hear) {
			if (msg.t === 'knock') view.knock = msg.at;
			if (msg.t !== 'door') return;
			const was = view.door;
			view.door = msg.door;
			if (msg.door === 'in' && was !== 'in') {
				closePanels();
				voice.say('kopp.letIn', 'kopp', true);
			}
			if (msg.door === 'shut' && was !== 'shut' && was !== 'open')
				voice.say('kopp.notNow', 'kopp', true);
		},
		knock() {
			closePanels();
			const { look, color } = myPlayer(world).avatar;
			void together?.say({ t: 'knock', face: { look, color } });
		},
		/** ✖ while waiting for the answer. */
		giveUp: () => void together?.say({ t: 'knock', face: null }),
		answer(yes: boolean) {
			if (view.knock) void together?.say({ t: 'letIn', n: view.knock.n, yes });
			view.knock = null;
		}
	};
}
