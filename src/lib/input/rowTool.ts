import { sfx } from '#lib/audio/sfx.ts';
import { closePanels, nothingOpen, view } from '#lib/game.svelte.ts';
import { act } from '#lib/me.ts';
import type { RobotId, Vec3 } from '#lib/shared/save.ts';
import { pausedBy } from '#lib/sim/aside.ts';
import { LONGEST, type Card, type Condition, type Row } from '#lib/sim/robots/row.ts';
import type { World } from '#lib/sim/world.ts';

// 🃏: the child lays a row of cards for one robot, and ▶ makes it do them in order (sim/robots/row.ts). When
// the row is over, or ✋ has stopped it, the cards come back, so that the child can change them and try again.

export function createRowTool(world: World, ahead: () => Vec3) {
	let running: Row | null = null; // the row that ▶ started

	function open(robot: RobotId, cards: Card[] = []) {
		closePanels();
		view.row = { robot, cards: [...cards], when: null, picked: null };
	}

	return {
		open: (robot: RobotId) => open(robot),
		/** "Kui on öö": the next card is done only then. A second tap takes it back. */
		when(condition: Condition) {
			if (view.row) view.row.when = view.row.when === condition ? null : condition;
		},
		add({ job, thing }: Card) {
			const { row } = view;
			if (!row || row.cards.length >= LONGEST) return;
			row.cards.push({ job, thing, when: row.when });
			row.when = row.picked = null;
		},
		/** The first tap takes a card in hand, and a tap on another one swaps the two. */
		tap(i: number) {
			const { row } = view;
			if (!row?.cards[i]) return;
			if (row.picked === null) row.picked = i;
			else {
				const { cards, picked } = row;
				[cards[picked], cards[i]] = [cards[i], cards[picked]];
				row.picked = null;
			}
		},
		/** Takes the card in hand out of the row. */
		remove() {
			if (!view.row || view.row.picked === null) return;
			view.row.cards.splice(view.row.picked, 1);
			view.row.picked = null;
		},
		start() {
			if (!view.row) return;
			const { robot } = view.row;
			const cards = view.row.cards.map((c) => ({ ...c }));
			act(world, { t: 'startRow', robot, cards, near: ahead() }, ({ ok }) => {
				if (!ok) return sfx.nope();
				running = world.row;
				closePanels();
			});
		},
		/** Once a frame: brings the cards back when the row is over, unless the child is busy with something else. */
		frame() {
			if (!running || world.row === running) return;
			const { robot, cards } = running;
			running = null;
			if (!world.row && !pausedBy(world) && nothingOpen()) open(robot, cards);
		}
	};
}

export type RowTool = ReturnType<typeof createRowTool>;
