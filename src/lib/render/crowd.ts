import { CylinderGeometry, Group, InstancedMesh, Matrix4 } from 'three';
import { melt } from './melt.ts';
import { friendBody } from './quest/friends.ts';
import { add, box, mat, type V } from './sea/parts.ts';

// The animals of the adventure who cheer at a race, on bales of hay and with flags: along the road of the rally, and round the course on the meadow.

const KINDS = ['bear', 'cat', 'penguin', 'bunny', 'fox', 'pig', 'hedgehog', 'owl'] as const;
export const FLAGS = [0xff5d73, 0xffd23f, 0x5ad1ff, 0x9be15d];
const HAY = 0.7; // blocks high
const bale = box(1.3, HAY, 1.2);
const straw = mat(0xf0cd6a);
const painted = mat(0xffffff, { vertexColors: true });

const flags = FLAGS.map((color) => {
	const parts = new Group();
	add(parts, new CylinderGeometry(0.025, 0.025, 0.9, 5), mat(0xfffaf0), [0, 0.45, 0]);
	add(parts, box(0.42, 0.28, 0.03), mat(color), [0.22, 0.75, 0]);
	return melt(parts, painted);
});

/** `yaw`: which way each of them looks. */
export function createCrowd(places: { at: V; yaw: number }[]) {
	const group = new Group();
	const hay = new InstancedMesh(bale, straw, places.length);
	hay.castShadow = hay.receiveShadow = true;
	group.add(hay);
	const fans = places.map(({ at: [x, y, z], yaw }, i) => {
		hay.setMatrixAt(i, new Matrix4().makeTranslation(x, y + HAY / 2, z));
		const fan = friendBody(KINDS[i % KINDS.length]);
		fan.position.set(x, y + HAY, z);
		fan.rotation.y = yaw;
		const flag = flags[i % 4].clone();
		flag.position.set(0.34, 0.35, 0.1);
		group.add(fan.add(flag));
		return { fan, flag, y: y + HAY, z };
	});
	return {
		group,
		/** The nearer a runner, the higher they jump. `runners`: the z of each, the child's first. `hopped`: seconds since all of them should hop. */
		update(t: number, runners: number[], party: boolean, hopped: number) {
			for (const [i, { fan, flag, y, z }] of fans.entries()) {
				const near = Math.min(...runners.map((r) => Math.abs(r - z)));
				const joy = party ? 1 : Math.max(0.15, 1 - near / 14);
				const since = (hopped - Math.abs(runners[0] - z) * 0.012) / 0.55; // the nearest ones first
				const hop = since > 0 && since < 1 ? Math.sin(since * Math.PI) * 1.5 : 0;
				fan.position.y = y + Math.max(hop, Math.abs(Math.sin(t * 6 + i * 1.7)) * 0.55 * joy);
				fan.rotation.z = hop * 0.25 * (i % 2 ? 1 : -1);
				flag.rotation.z = Math.sin(t * 9 + i) * 0.5 * joy;
			}
		},
		dispose: () => void hay.dispose()
	};
}
