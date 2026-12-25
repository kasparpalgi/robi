import { sfx } from '#lib/audio/sfx.ts';
import { voice } from '#lib/audio/voice.ts';
import { closePanels, view } from '#lib/game.svelte.ts';
import { act, me } from '#lib/me.ts';
import { tell } from '#lib/play-clock.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import { learn, tagPace } from '#lib/sim/challenge.ts';
import { bodyOf } from '#lib/sim/tag/run.ts';
import { inJam } from '#lib/sim/tag/tag.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';

const NEAR = 2; // blocks: a tap this close to somebody is for them. They run, and fingers are small

/** Tag with jam (sim/tag/): its buttons, taps, sounds, and how it has gone for the child `who`. Everybody on the island plays. */
export function createTagTool(world: World, deselect: () => void, who?: string) {
	const chase = (id?: string) => act(world, { t: 'chase', id });
	return {
		/** ▶ on the card, or 🔁. */
		start() {
			voice.hush();
			const pace = tagPace(world, view.raceLevel);
			act(world, { t: 'startTag', pace }, ({ ok }) => {
				if (!ok) sfx.nope();
				closePanels();
			});
		},
		/** ✖ */
		leave: () => act(world, { t: 'leaveTag' }),
		chase,
		/** A tap on somebody clean runs after them, if the player is in jam. Any other one walks there. */
		tap(at: Vec3 | null) {
			const { tag } = world;
			if (!at || !tag) return;
			const far = (id: string) => {
				const [x, , z] = bodyOf(world, id)!.pos;
				return Math.hypot(at[0] + 0.5 - x, at[2] + 0.5 - z);
			};
			const clean = tag.mates.filter((m) => !m.jam && far(m.id) < NEAR);
			const it = clean.sort((a, b) => far(a.id) - far(b.id))[0];
			if (it && inJam(world, me)) chase(it.id);
			else act(world, { t: 'walkTo', at });
		},
		heard(e: GameEvent) {
			if (e.t === 'raceCount' && world.tag && e.left === 3) {
				// Perhaps somebody else has begun it: what was open here waits.
				deselect();
				closePanels();
				voice.say(inJam(world, me) ? 'tilk.tagChase' : 'tilk.tagRun', 'tilk', true);
			}
			if (e.t === 'caught') {
				sfx.splat();
				sfx.giggle();
				if (e.id === me) voice.say('tilk.tagCaught', 'tilk', true);
			}
			if (e.t !== 'tagWon') return;
			const won = e.won.includes(me);
			sfx.win();
			voice.say(won ? 'tilk.tagWon' : 'tilk.tagOver', 'tilk', true);
			learn(world.challenge, 'tag', view.raceLevel, won);
			if (who) void tell(who, { raced: { kind: 'tag', level: view.raceLevel, won } });
		}
	};
}
