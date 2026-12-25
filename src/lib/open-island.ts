import { giveThrough, playAs, showAhead } from '#lib/me.ts';
import { joinedSaver, openWorld, type Saver } from '#lib/save-client.ts';
import { createSharedIsland, type SharedIsland } from '#lib/shared-island.ts';
import { P1 } from '#lib/shared/save.ts';
import { emptyWorld, drainEvents, type World } from '#lib/sim/world.ts';
import type { Together } from '#lib/together.ts';

// How a page gets its island: the saved one, or, when somebody in the family plays on it already, from them.

const BEAT = 200; // ms between two signs of life on an island that others play on too

export interface OpenIsland {
	world: World;
	saver: Saver;
	fresh: boolean; // nobody has ever played on it
	joined: boolean;
	/** Undefined without a server. */
	island?: SharedIsland;
	/** The world is ready, and others may come. */
	open(): void;
	stop(): void;
}

interface Ui {
	busy: (b: boolean) => void; // a save starts or ends
	face: () => Promise<{ look: number; color: number } | null>; // who comes to an island that somebody plays on. Null: as it was there
}

export async function openIsland(id: string, ui: Ui, together?: Together): Promise<OpenIsland> {
	if (together?.role() === 'joined') return join(id, ui, together);
	const visitor = together?.role() === 'visitor';
	const { world, saver, fresh } = await openWorld(id, ui.busy, visitor, together?.id);
	// Who else was there when it was saved has gone.
	for (const one of [...world.players.keys()]) if (one !== P1) world.players.delete(one);
	if (together) return { world, fresh, joined: false, ...share(world, saver, together) };
	return { world, saver, fresh, joined: false, open() {}, stop: saver.stop };
}

async function join(id: string, { busy, face }: Ui, together: Together): Promise<OpenIsland> {
	const world = emptyWorld(0, { id });
	const shared = share(world, joinedSaver(world, busy, together.id), together);
	shared.open();
	const avatar = await face();
	await shared.island.enter(avatar?.look, avatar?.color);
	drainEvents(world); // nothing is drawn yet
	return { world, fresh: false, joined: true, ...shared };
}

/** This page's commands go through the shared island from now on, and `saver` saves it whenever it is this page's. */
function share(world: World, saver: Saver, together: Together) {
	const island = createSharedIsland(world, together.say);
	playAs(together.role() === 'visitor' ? P1 : together.me); // on a copy of its own a guest is the only player
	giveThrough(island.give);
	const beat = setInterval(island.beat, BEAT);
	return {
		saver,
		island,
		open: () =>
			together.onIsland((msg) => {
				island.hear(msg);
				if (msg.t === 'role' || msg.t === 'hold') saver.hold(together.role() === 'owner');
			}),
		stop() {
			clearInterval(beat);
			saver.stop();
			together.stop();
			giveThrough(null);
			showAhead(null);
			playAs(P1);
		}
	};
}
