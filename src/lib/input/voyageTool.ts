import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { act, me } from '#lib/me.ts';
import type { Renderer } from '#lib/render/scene.ts';
import type { Result } from '#lib/sim/commands.ts';
import { PLACES, SHIP, SLED } from '#lib/sim/voyage/isle.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';
import type { createObjectTool } from './objectTool.ts';

const FOUND = { fall: 'voyageFall', tree: 'voyageTree', bridge: 'voyageBridge' } as const;

const AGAIN = 8000; // ms until it says the same once more
const say = (line: string) => voice.say(`piilu.${line}`, 'piilu', true);

let told = -AGAIN;
/** On the second island some ground stays as it is (sim/voyage/ways.ts). When that is why something was refused, Piilu says so. */
export function tellKept(result: Result) {
	if (result.ok || result.reason !== 'kept') return;
	sfx.nope();
	if (performance.now() - told < AGAIN) return;
	told = performance.now();
	say('voyageKeep');
}

/** The second island (sim/voyage/): its buttons, taps and sounds. Everybody on the island goes along. */
export function createVoyageTool(
	world: World,
	renderer: Pick<Renderer, 'pickObject'>,
	things: Pick<ReturnType<typeof createObjectTool>, 'select'>
) {
	let slid = false; // this child has been down the mountain on this voyage
	/** ⛵: only who began the voyage ends it, and says so by a tap on the ship too. */
	const leave = () => act(world, { t: 'leaveVoyage' }, ({ ok }) => ok || sfx.nope());
	/** 🛷, or a tap on the sledge: up the mountain, and down. */
	function sled() {
		closePanels();
		things.select(null);
		act(world, { t: 'sled' }, ({ ok }) => ok || sfx.nope());
	}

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
		sled,
		/** A tap with nothing in hand on the ship or the sledge. False: it does what it does at home. */
		tap(x: number, y: number): boolean {
			if (world.voyage?.step !== 'here') return true; // at sea there is nothing to do
			const id = view.tool === 'walk' && !view.moving ? renderer.pickObject(x, y) : null;
			if (id === SHIP.id) leave();
			else if (id === SLED.id) sled();
			else return false;
			return true;
		},
		heard(e: GameEvent) {
			if (e.t === 'voyageStep') {
				if (e.step === 'back') voice.hush(); // what was still to be said about the island is over
				if (e.step === 'here') say(world.isle ? 'voyageStill' : 'voyageHere');
				else {
					// Perhaps somebody else has begun or ended it: what was open here is shut.
					things.select(null);
					closePanels();
					sfx.splash();
				}
				if (e.step === 'out') {
					slid = false;
					say('voyageStart');
				}
			}
			if (e.t === 'sled' && e.by === me) {
				if (e.hop) sfx.giggle();
				else sfx.go();
				if (!slid) say('sledGo');
				slid = true;
			}
			if (e.t === 'voyageOver') say('voyageBack');
			if (e.t !== 'secret') return;
			sfx.win();
			say(FOUND[e.place]);
			if (world.voyage?.found.length === PLACES.length) voice.say('piilu.voyageAll');
		}
	};
}
