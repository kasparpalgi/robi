import { DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import type { ObjectInstance, Rot, Size, Vec3 } from '#lib/shared/save.ts';
import { defOf, type ObjectDef } from '#lib/sim/catalog/index.ts';
import { objectBox } from '#lib/sim/collide.ts';
import type { GameEvent, World } from '#lib/sim/world.ts';
import { poseAt } from './anim.ts';
import { createBursts } from './bursts.ts';
import { SCALE, buildBody } from './parts.ts';
import { floating, type Rides } from './rides.ts';

const SPLASH = [0x4fc3f7, 0xa5e6ff, 0xffffff];
const CHEER = [0xffd23f, 0xff6b9d, 0x5ad1ff, 0x9be15d];

interface Entry {
	root: Group;
	pivot: Group; // the tap animation moves this
	anim?: { action: ObjectDef['tap']; t: number };
}

/** Puts a body in a root at the object's place, turned and sized. Returns the root and the pivot the animations move. */
export function mount(obj: ObjectInstance, body: Group): Entry {
	const box = objectBox(obj);
	const pivot = new Group().add(body);
	const root = new Group().add(pivot);
	root.position.set((box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2);
	root.rotation.y = (-obj.rot * Math.PI) / 2;
	root.scale.setScalar(SCALE[obj.size]);
	return { root, pivot };
}

/**
 * The world's objects, each drawn from its catalogue parts, with their tap animations, the ring
 * around the selected one and the see-through preview of one about to be placed. Reads the world.
 */
export function createObjects(world: World, rides: Rides) {
	const group = new Group();
	const bursts = createBursts(group);
	const entries = new Map<string, Entry>();

	const ring = new Mesh(
		new RingGeometry(0.9, 1, 40),
		new MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.9, side: DoubleSide })
	);
	ring.rotation.x = -Math.PI / 2;
	ring.visible = false;
	let selected: string | null = null;
	group.add(ring);

	let drawn: string[] | null = null;
	function draw(obj: ObjectInstance) {
		const def = defOf(obj.defId);
		const old = entries.get(obj.id);
		old?.root.removeFromParent();
		if (!def) return entries.delete(obj.id);
		const entry = mount(obj, buildBody(def, obj.colors, obj.state));
		entry.anim = old?.anim;
		const { x, z } = entry.root.position;
		entry.root.position.y = floating(world, obj, x, z) ?? entry.root.position.y;
		entry.root.visible = !drawn || drawn.includes(obj.id);
		entries.set(obj.id, entry);
		group.add(entry.root);
	}
	for (const obj of world.objects.values()) draw(obj);

	let preview: { key: string; entry: Entry } | null = null;
	const hidePreview = () => {
		preview?.entry.root.removeFromParent();
		preview = null;
	};

	return {
		group,
		/** The world's events from this frame: objects placed, changed, removed or tapped. */
		apply(events: GameEvent[]) {
			for (const e of events) {
				if (e.t === 'trick' && (e.trick === 'splash' || e.trick === 'slalom'))
					bursts.spawn(
						e.trick === 'splash' ? SPLASH : CHEER,
						[e.at[0], e.at[1] + 0.3, e.at[2]],
						24
					);
				if (e.t === 'objectRemoved') {
					entries.get(e.id)?.root.removeFromParent();
					entries.delete(e.id);
					continue;
				}
				const obj =
					(e.t === 'objectPlaced' || e.t === 'objectChanged' || e.t === 'objectTapped') &&
					world.objects.get(e.id);
				if (!obj) continue;
				if (e.t !== 'objectTapped') draw(obj);
				else {
					const def = defOf(obj.defId);
					const entry = entries.get(obj.id);
					if (!def || !entry || rides.poseOf(obj.id)) continue; // somebody has got in
					entry.anim = { action: def.tap, t: 0 };
					const box = objectBox(obj);
					const top = box.min[1] + Math.min(def.footprint[1], 2) * SCALE[obj.size];
					if (def.burst)
						bursts.spawn(def.burst, [
							(box.min[0] + box.max[0]) / 2,
							top,
							(box.min[2] + box.max[2]) / 2
						]);
				}
			}
		},
		update(dt: number) {
			bursts.update(dt);
			for (const [id, e] of entries) {
				const ridden = rides.poseOf(id);
				if (ridden) {
					e.root.position.set(...ridden.at);
					e.root.rotation.set(ridden.pitch, ridden.yaw, 0, 'YXZ');
				}
				if (!e.anim) continue;
				e.anim.t += dt;
				const pose = poseAt(e.anim.action, e.anim.t);
				if (!pose) e.anim = undefined;
				e.pivot.position.set(0, pose?.y ?? 0, pose?.z ?? 0);
				e.pivot.rotation.set(pose?.rx ?? 0, pose?.ry ?? 0, pose?.rz ?? 0);
				e.pivot.scale.set(1, pose?.squash ?? 1, 1);
			}
			const obj = selected ? world.objects.get(selected) : undefined;
			ring.visible = Boolean(obj);
			if (!obj) return;
			const { min, max } = objectBox(obj);
			const pulse = 1 + Math.sin(performance.now() / 150) * 0.05;
			const r = (Math.max(max[0] - min[0], max[2] - min[2]) / 2 + 0.35) * pulse;
			ring.position.set((min[0] + max[0]) / 2, min[1] + 0.06, (min[2] + max[2]) / 2);
			ring.scale.set(r, r, 1);
		},
		/** Draws only the objects with these ids from now on (null: all of them again). */
		only(ids: string[] | null) {
			drawn = ids;
			for (const [id, { root }] of entries) root.visible = !ids || ids.includes(id);
		},
		/** The ring on the ground around one object (or none). */
		select(id: string | null) {
			selected = id;
		},
		/** A see-through copy of an object where it would go, red if it does not fit. Null hides it. */
		preview(def: ObjectDef | null, at: Vec3, rot: Rot, size: Size, ok: boolean) {
			if (!def) return hidePreview();
			const key = `${def.id}${rot}${size}${ok}`;
			const obj = { id: 'preview', defId: def.id, at, rot, size, colors: [] };
			if (preview?.key !== key) {
				hidePreview();
				preview = { key, entry: mount(obj, buildBody(def, [], undefined, { ok })) };
				group.add(preview.entry.root);
			}
			const box = objectBox(obj);
			preview.entry.root.position.set(
				(box.min[0] + box.max[0]) / 2,
				box.min[1],
				(box.min[2] + box.max[2]) / 2
			);
		}
	};
}
