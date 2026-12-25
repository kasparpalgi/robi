import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, nothingOpen, view } from '#lib/game.svelte.ts';
import { act, me } from '#lib/me.ts';
import type { FriendKind } from '#lib/shared/save.ts';
import { animalsHere } from '#lib/sim/animals.ts';
import { HATS, opened } from '#lib/sim/quest/hats.ts';
import { dirtyFor } from '#lib/sim/quest/wash.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';

/**
 * The adventure with the animals in jam (sim/quest/): its buttons, its sounds and what it has brought at the end. Everybody
 * on the island is in it. `jump` makes an animal jump for joy.
 */
export function createQuestTool(world: World, jump: (id: string) => void) {
	let stars = world.album.stars; // before it began
	let clean: FriendKind[] = []; // washed in this one
	let stuck = false; // the child has heard what jam does

	/** 💦 for what is nearest, or water on one of them. */
	const wash = (id?: string) =>
		act(world, { t: 'wash', id }, ({ ok }) => {
			if (!ok) sfx.nope();
		});

	return {
		/** ▶ on the card. */
		start() {
			act(world, { t: 'startQuest' }, ({ ok }) => {
				if (!ok) sfx.nope();
				closePanels();
				voice.hush(); // Tilk calls everybody now
			});
		},
		/** ✖ */
		leave: () => act(world, { t: 'leaveQuest' }),
		wash,
		/** A tap on an animal, the king or a friend in jam. A clean animal jumps, and says who it is. */
		tap(id: string): boolean {
			if (dirtyFor(world, me).some((d) => d.id === id)) {
				wash(id);
				return true;
			}
			const animal = animalsHere(world).find((a) => a.id === id);
			if (!animal || view.tool !== 'walk') return false;
			jump(id);
			sfx.giggle();
			voice.say(`friends.${animal.kind}`);
			return true;
		},
		/** 🎩 */
		hats() {
			closePanels();
			view.hats = true;
		},
		/** A hat, or 0 for none. One that is still shut says what it needs. */
		wear(hat: number) {
			if (!opened(hat, world.album.stars)) return voice.say('tilk.moreStars', 'tilk', true);
			act(world, { t: 'wear', hat });
			sfx.pop();
			voice.say(`hats.${hat}`);
		},
		heard(e: GameEvent) {
			if (e.t === 'questStep') {
				if (e.step === 'find') stuck = false;
				if (e.step === 'party') sfx.win();
			}
			if (e.t === 'squirt' && e.by === me) sfx.squirt();
			if (e.t === 'gotStar') sfx.star();
			if (e.t === 'splat') sfx.splat();
			if (e.t === 'jammed' && e.by === me && !stuck) {
				stuck = true;
				voice.say('tilk.jamStuck');
			}
			if (e.t === 'cleaned') {
				sfx.pop();
				const animal = world.quest?.animals.find((a) => a.id === e.id);
				if (animal) voice.say(`friends.${animal.kind}`);
			}
			if (e.t === 'questOver' && e.won && nothingOpen() && !view.ending) {
				const { stars: now } = world.album;
				const hats = [...HATS.keys()].filter((hat) => opened(hat, now) && !opened(hat, stars));
				view.prize = { friends: clean, hats };
			}
		},
		/** Once a frame. */
		frame() {
			const { quest } = world;
			if (!quest) return void (stars = world.album.stars);
			clean = quest.animals.filter((a) => a.by).map((a) => a.kind as FriendKind);
		}
	};
}
