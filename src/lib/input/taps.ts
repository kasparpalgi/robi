import { sfx } from '#lib/audio/sfx.ts';
import { shown, view } from '#lib/game.svelte.ts';
import { act } from '#lib/me.ts';
import { palette } from '#lib/render/palette.ts';
import type { Renderer } from '#lib/render/scene.ts';
import { cellBox } from '#lib/sim/collide.ts';
import type { createDiary } from '#lib/sim/diary.ts';
import { kept } from '#lib/sim/voyage/ways.ts';
import type { World } from '#lib/sim/world.ts';
import { buildCommand, inReach, targetCell } from './build.ts';
import type { createFindTool } from './findTool.ts';
import type { createMatchTool } from './matchTool.ts';
import type { createObjectTool } from './objectTool.ts';
import type { createOrderTool } from './orderTool.ts';
import type { PointerHandlers } from './pointer.ts';
import type { createQuestTool } from './questTool.ts';
import type { createRideTool } from './rideTool.ts';
import type { createTagTool } from './tagTool.ts';
import { tellKept, type createVoyageTool } from './voyageTool.ts';

/** What a tap on the island does: it depends on the tool in the child's hand and on what was hit. */
export function createTaps(
	world: World,
	renderer: Renderer,
	tool: ReturnType<typeof createObjectTool>,
	order: ReturnType<typeof createOrderTool>,
	diary: ReturnType<typeof createDiary>,
	find: ReturnType<typeof createFindTool>,
	quest: ReturnType<typeof createQuestTool>,
	match: ReturnType<typeof createMatchTool>,
	tag: ReturnType<typeof createTagTool>,
	ride: ReturnType<typeof createRideTool>,
	voyage: ReturnType<typeof createVoyageTool>
): PointerHandlers {
	/** The cell the build or erase tool works on at this point of the screen. */
	const aimed = (x: number, y: number, erase: boolean) => {
		const hit = renderer.aim(x, y);
		return hit && targetCell(hit, erase);
	};
	const walk = (x: number, y: number) => {
		const at = renderer.pick(x, y);
		if (at) act(world, { t: 'walkTo', at });
	};
	/** A chest nobody has opened yet. It opens with any tool in hand: a block is not what was meant. */
	const shutChest = (x: number, y: number) => {
		const obj = world.objects.get(renderer.pickObject(x, y) ?? '');
		return obj?.defId === 'chest' && !obj.state?.on;
	};
	return {
		tap(x, y) {
			if (world.find) {
				const thing = renderer.pickObject(x, y);
				return thing ? find.tap(thing) : walk(x, y);
			}
			if (world.race) return walk(x, y);
			if (world.match) return match.tap(renderer.pick(x, y));
			if (world.tag) return tag.tap(renderer.pick(x, y));
			if (world.voyage && voyage.tap(x, y)) return;
			if (view.placing) return order.move(x, y);
			if (view.moving) return tool.place(x, y);
			const animal = renderer.pickAnimal(x, y); // with any tool in hand, as a chest
			if (animal && quest.tap(animal)) return;
			if (view.visitor) return ride.tap(x, y) ? undefined : walk(x, y);
			const robot = view.tool === 'walk' && shown('robots') && renderer.pickRobot(x, y);
			if (robot) return (tool.select(null), order.open(robot));
			if (view.tool === 'walk' && ride.tap(x, y)) return;
			const building = view.tool === 'build' || view.tool === 'erase';
			if ((!building || shutChest(x, y)) && tool.tryTap(x, y)) return;
			if (view.tool === 'object') return tool.place(x, y);
			tool.select(null);
			if (view.tool === 'walk') return walk(x, y);
			const erase = view.tool === 'erase';
			const cell = aimed(x, y, erase);
			if (!cell) return;
			if (!inReach(world, cell)) return walk(x, y); // too far: walk closer first
			act(world, buildCommand(cell, erase, view.color, view.material), (result) => {
				if (!result.ok) return tellKept(result);
				if (!erase && !world.voyage) diary.placed(cell); // the pictures are of home
				renderer.puff(cell);
				if (erase) sfx.pop();
				else sfx.plop();
				renderer.ghost(null);
			});
		},
		hover(x, y) {
			if (view.moving || view.tool === 'object') return tool.hover(x, y);
			const erase = view.tool === 'erase';
			const cell = view.tool === 'walk' ? null : aimed(x, y, erase);
			const no = erase || (cell && kept(world, cellBox(cell)));
			renderer.ghost(cell, no ? 0xff5050 : palette.blocks[view.color]);
		},
		drags: (mouse) => !mouse || view.look,
		drag: (dx, dy) => renderer.camera.orbit(dx, dy)
	};
}
