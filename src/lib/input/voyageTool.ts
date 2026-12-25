import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels } from '#lib/game.svelte.ts';
import { act } from '#lib/me.ts';
import type { Renderer } from '#lib/render/scene.ts';
import { PLACES, SHIP } from '#lib/sim/voyage/isle.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';
import type { createObjectTool } from './objectTool.ts';

const FOUND = { fall: 'voyageFall', tree: 'voyageTree', bridge: 'voyageBridge' } as const;

/** The second island (sim/voyage/): its buttons, taps and sounds. Everybody on the island goes along. `pet` is a tap on an animal. */
export function createVoyageTool(
	world: World,
	renderer: Pick<Renderer, 'pickAnimal' | 'pickObject'>,
	things: Pick<ReturnType<typeof createObjectTool>, 'select' | 'tapObject'>,
	pet: (id: string) => boolean
) {
	const say = (line: string) => voice.say(`piilu.${line}`, 'piilu', true);
	/** ⛵: only who began the voyage ends it, and says so by a tap on the ship too. */
	const leave = () => act(world, { t: 'leaveVoyage' }, ({ ok }) => ok || sfx.nope());

	return {
		/** ▶ on the card. */
		start() {
			voice.hush();
			act(world, { t: 'startVoyage' }, ({ ok }) => {
				if (!ok) sfx.nope();
				closePanels();
			});
		},
		leave,
		/** A tap on the owl, the ship, or something to play with. False: walk there. */
		tap(x: number, y: number): boolean {
			const animal = renderer.pickAnimal(x, y);
			if (animal) return pet(animal);
			const id = renderer.pickObject(x, y);
			if (id === SHIP.id) leave();
			else if (id) things.tapObject(id);
			return id !== null;
		},
		heard(e: GameEvent) {
			if (e.t === 'voyageStep') {
				if (e.step === 'back') voice.hush(); // what was still to be said about the island is over
				if (e.step === 'out') {
					// Perhaps somebody else has begun it: what was open here waits.
					things.select(null);
					closePanels();
					say('voyageStart');
				}
				if (e.step === 'here') say('voyageHere');
				else sfx.splash();
			}
			if (e.t === 'voyageOver') say('voyageBack');
			if (e.t !== 'secret') return;
			sfx.win();
			say(FOUND[e.place]);
			if (world.voyage?.found.length === PLACES.length) voice.say('piilu.voyageAll');
		}
	};
}
