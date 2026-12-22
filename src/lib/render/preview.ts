import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';
import type { Plan } from '#lib/sim/blueprints/index.ts';
import type { Box } from '#lib/sim/collide.ts';
import { COLORS, WATER } from '#lib/sim/world.ts';
import { mount } from './objects.ts';
import { palette } from './palette.ts';
import { buildBody } from './parts.ts';
import { defOf } from '#lib/sim/catalog/index.ts';

// A whole build as one body: for its picture on a card, and see-through where a robot will build it.

const cube = new BoxGeometry(1, 1, 1);
const solid = new MeshStandardMaterial({ roughness: 0.8 });
const ghost = (ok: boolean) =>
	new MeshStandardMaterial({
		color: ok ? 0xffffff : 0xff5050,
		emissive: ok ? 0x333333 : 0x881111,
		transparent: true,
		opacity: 0.65
	});
const ghosts = { fits: ghost(true), red: ghost(false) };

/** The blocks and objects of a build, in world cells. */
export function planBody(plan: Plan, look?: { ok: boolean }): Group {
	const group = new Group();
	const material = !look ? solid : look.ok ? ghosts.fits : ghosts.red;
	const mesh = new InstancedMesh(cube, material, plan.blocks.length);
	const [matrix, color] = [new Matrix4(), new Color()];
	plan.blocks.forEach(([[x, y, z], b], i) => {
		mesh.setMatrixAt(i, matrix.makeTranslation(x + 0.5, y + 0.5, z + 0.5));
		mesh.setColorAt(i, color.setHex(b === WATER ? palette.lake : palette.blocks[(b - 1) % COLORS]));
	});
	group.add(mesh);
	for (const piece of plan.objects) {
		const obj = { ...piece, id: '' };
		const body = buildBody(defOf(obj.defId)!, obj.colors, obj.state, look);
		group.add(mount(obj, body).root);
	}
	return group;
}

/** Where the camera looks to see a whole box, and from how far. */
export function viewOf({ min, max }: Box): { at: number[]; away: number; inside: number } {
	const size = Math.hypot(...max.map((v, i) => v - min[i]));
	return {
		at: [(min[0] + max[0]) / 2, min[1] + (max[1] - min[1]) * 0.45, (min[2] + max[2]) / 2],
		away: Math.max(9, size * 1.7), // room for the buttons above it
		inside: size / 2
	};
}

/** The build a child is choosing a spot for, and where the camera should look meanwhile. */
export function createPlanPreview() {
	const group = new Group();
	let look: ReturnType<typeof viewOf> | null = null;
	return {
		group,
		look: () => look,
		show(plan: Plan | null, ok: boolean) {
			for (const old of group.children) (old.children[0] as InstancedMesh).dispose(); // its instance buffers only
			group.clear();
			look = null;
			if (!plan) return;
			group.add(planBody(plan, { ok }));
			look = viewOf(plan.box);
		}
	};
}
