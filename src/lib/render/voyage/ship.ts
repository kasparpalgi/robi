import { Group } from 'three';
import { defOf } from '#lib/sim/catalog/index.ts';
import { objectBox } from '#lib/sim/collide.ts';
import { SHIP } from '#lib/sim/voyage/isle.ts';
import { atSea, type Voyage } from '#lib/sim/voyage/voyage.ts';
import { mount } from '../objects.ts';
import { buildBody } from '../parts.ts';
import type { V } from '../sea/parts.ts';

const VIEW = { away: 19, inside: 7 }; // blocks: the camera steps back from the ship
const { min, max } = objectBox(SHIP);
const [MIDDLE, HALF] = [(min[2] + max[2]) / 2, (max[2] - min[2]) / 2];

export const shipBody = () => buildBody(defOf(SHIP.defId)!, SHIP.colors, undefined);

/** The ship while it sails. At the beach it is an object of the island like any other. */
export function createShip() {
	const { root, pivot } = mount(SHIP, shipBody());
	const group = new Group().add(root);
	let far = 0;
	let turn = 0;
	return {
		group,
		/** Where the camera looks: at the whole ship. */
		look: () => (root.visible ? { at: [root.position.x, 2, root.position.z] as V, ...VIEW } : null),
		/** Where its bow cuts the water, when it is on its way. */
		bow: (): V | null =>
			root.visible && turn < 0.1 ? [root.position.x, 1.6, root.position.z - HALF] : null,
		update(dt: number, voyage: Voyage | null) {
			const now = voyage && atSea(voyage);
			root.visible = now !== null;
			if (now === null) return void (turn = 0);
			// As smooth as those who stand on it (avatar.ts), but it does not come from nowhere.
			far = Math.abs(now - far) > 6 ? now : far + (now - far) * (1 - Math.exp(-dt * 25));
			root.position.z = MIDDLE + far;
			const back = voyage!.step === 'back';
			turn += ((back ? Math.PI : 0) - turn) * (1 - Math.exp(-dt * 2));
			pivot.rotation.set(0, turn, Math.sin(performance.now() / 700) * 0.02);
		}
	};
}
