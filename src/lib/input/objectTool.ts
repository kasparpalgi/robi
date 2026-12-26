import { sfx } from '#lib/audio/sfx.ts';
import { shown, view } from '#lib/game.svelte.ts';
import { act, myPlayer } from '#lib/me.ts';
import type { Renderer } from '#lib/render/scene.ts';
import type { Hit } from '#lib/render/picking.ts';
import type { Vec3 } from '#lib/shared/save.ts';
import { defOf, isFixed } from '#lib/sim/catalog/index.ts';
import { fits, objectBox, reaches } from '#lib/sim/collide.ts';
import type { Command } from '#lib/sim/commands.ts';
import { kept } from '#lib/sim/voyage/ways.ts';
import { inBounds, type World } from '#lib/sim/world.ts';
import { inReach } from './build.ts';
import {
	anchor,
	approach,
	copyCommand,
	moveCommand,
	placeCommand,
	recolorCommand,
	resizeCommand,
	rotateCommand
} from './objects.ts';
import { tellKept } from './voyageTool.ts';

export type RingButton = 'move' | 'rotate' | 'copy' | 'color' | 'size' | 'remove';

/** The cell beside the face that was hit: where an object stands. */
const cellAbove = (hit: Hit): Vec3 | null => {
	const cell = hit.block.map((v, i) => v + hit.normal[i]) as unknown as Vec3;
	return inBounds(cell) ? cell : null;
};

/**
 * Objects in the world: placing from the catalogue, tapping them, and the ring of buttons around
 * the selected one. Every change goes through a sim command, so ↶ undoes it.
 */
export function createObjectTool(world: World, renderer: Renderer) {
	let pending: string | null = null; // a ride to start once the avatar has walked over
	const walk = (at: Vec3, done?: () => void) => act(world, { t: 'walkTo', at }, done);

	function select(id: string | null) {
		view.selected = id;
		view.moving = false;
		view.ring = null;
		view.resizable =
			id !== null && (defOf(world.objects.get(id)?.defId ?? '')?.sizes.length ?? 0) > 1;
		renderer.select(id);
	}

	/** A tap on an object: it does its thing, and the ring of buttons opens round it. */
	function tapObject(id: string) {
		const obj = world.objects.get(id);
		if (!obj) return;
		// No buttons round what belongs to the island, nor before the intro has shown 🎠.
		select(isFixed(obj) || !shown('catalog') ? null : id);
		act(world, { t: 'tapObject', id }, ({ ok }) => {
			// A ride needs the avatar close: walk there, then it starts.
			if (!ok) walk(approach(obj), () => (pending = id));
		});
	}

	function run(cmd: Command | null, then = () => {}) {
		const refused = () => {
			sfx.nope();
			view.shake++;
		};
		if (!cmd) return refused();
		act(world, cmd, (result) => {
			// 'asking': the other one built it today, and says if it may go (ui/AskCard.svelte).
			tellKept(result);
			if (!result.ok && result.reason !== 'asking') return refused();
			if (result.ok) sfx.plop();
			then();
		});
	}

	return {
		select,
		tapObject,
		/** Does this screen point have an object on it? Then it was tapped. */
		tryTap(x: number, y: number): boolean {
			const id = renderer.pickObject(x, y);
			if (id) tapObject(id);
			return id !== null;
		},
		/** A tap on the ground with an object picked from the catalogue, or with "move" pressed. */
		place(x: number, y: number) {
			const hit = renderer.aim(x, y);
			const cell = hit && cellAbove(hit);
			if (!cell) return;
			const moving = view.moving && view.selected ? world.objects.get(view.selected) : undefined;
			const def = defOf(moving?.defId ?? view.defId ?? '');
			if (!def) return;
			if (!inReach(world, cell)) return void walk(cell); // too far: walk closer first
			const at = anchor(def, moving?.rot ?? 0, cell);
			if (moving) {
				run(moveCommand(moving.id, at), () => (view.moving = false));
				renderer.preview(null, at, 0, 'M', true);
			} else
				run(placeCommand(def, at), () => {
					renderer.puff(cell);
					renderer.preview(null, at, 0, 'M', true);
				});
		},
		/** The mouse over the ground: a see-through copy of what a tap would place or move. */
		hover(x: number, y: number) {
			const moving = view.moving && view.selected ? world.objects.get(view.selected) : undefined;
			const def = defOf(moving?.defId ?? (view.tool === 'object' ? (view.defId ?? '') : ''));
			const hit = def && !renderer.pickObject(x, y) ? renderer.aim(x, y) : null;
			const cell = hit && cellAbove(hit);
			if (!def || !cell) return renderer.preview(null, [0, 0, 0], 0, 'M', true);
			const [rot, size] = [moving?.rot ?? 0, moving?.size ?? 'M'];
			const at = anchor(def, rot, cell);
			const probe = { id: moving?.id ?? '', defId: def.id, at, rot, size, colors: [] };
			const ok = fits(world, probe) && !kept(world, objectBox(probe));
			renderer.preview(def, at, rot, size, ok);
		},
		/** Once a frame: start a ride when the avatar arrives, follow the selected object on the screen, drop it if it is gone. */
		frame() {
			if (pending) {
				const obj = world.objects.get(pending);
				const player = myPlayer(world);
				const near = obj && reaches(player, obj);
				if (near) act(world, { t: 'tapObject', id: pending });
				const walking = player.path.length > 0 && !player.steer.x && !player.steer.z;
				if (near || !walking) pending = null;
			}
			if (!view.selected) return;
			if (!world.objects.has(view.selected)) return select(null);
			const at = renderer.screenOf(view.selected);
			const [x, y] = at ? [Math.round(at[0]), Math.round(at[1])] : [NaN, NaN];
			if (view.ring?.x !== x || view.ring?.y !== y) view.ring = at ? { x, y } : null;
		},
		/** One of the six buttons round the selected object. */
		press(button: RingButton) {
			const obj = view.selected ? world.objects.get(view.selected) : undefined;
			const def = obj && defOf(obj.defId);
			if (!obj || !def) return;
			if (button === 'move') view.moving = !view.moving;
			else if (button === 'rotate') run(rotateCommand(world, obj));
			else if (button === 'copy') run(copyCommand(world, obj));
			else if (button === 'color') run(recolorCommand(obj, def));
			else if (button === 'size') run(resizeCommand(obj, def));
			else run({ t: 'removeObject', id: obj.id }, () => select(null));
		}
	};
}
