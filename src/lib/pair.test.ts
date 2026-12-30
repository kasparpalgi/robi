import { afterEach, describe, expect, it } from 'vitest';
import { knowNames } from '#lib/names.ts';
import { LEASH, inPicture, mateFace } from '#lib/pair.ts';
import { apply } from '#lib/sim/commands.ts';
import { flatWorld, p1 } from '#lib/sim/testing.ts';
import { tick } from '#lib/sim/tick.ts';

const face = { look: 2, color: 4 };
const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
afterEach(() => knowNames([]));

describe('two at one computer', () => {
	it('stand side by side, each goes its own way, and the second one can leave', () => {
		const w = flatWorld();
		expect(apply(w, { t: 'pair', face }).ok).toBe(true);
		const mate = w.players.get('p1b')!;
		expect(mate.avatar).toEqual(face);
		expect(far(mate.pos, p1(w).pos)).toBeLessThan(3);
		const [a, b] = [[...p1(w).pos], [...mate.pos]];
		for (let i = 0; i < 10; i++) {
			apply(w, { t: 'steer', x: 1, z: 0, jump: false });
			apply(w, { t: 'steer', x: 0, z: 1, jump: false }, undefined, 'p1b');
			tick(w);
		}
		expect(p1(w).pos[0]).toBeGreaterThan(a[0] + 1);
		expect(mate.pos[2]).toBeGreaterThan(b[2] + 1);
		apply(w, { t: 'pair', face: null });
		expect([...w.players.keys()]).toEqual(['p1']);
	});

	it('come together again when it is asked anew, and yawn and go together', () => {
		const w = flatWorld();
		apply(w, { t: 'join', look: 1, color: 1 }, undefined, 'p2');
		apply(w, { t: 'pair', face }, undefined, 'p2');
		w.players.get('p2b')!.pos = [2.5, 3, 2.5];
		apply(w, { t: 'pair', face }, undefined, 'p2');
		expect(far(w.players.get('p2b')!.pos, w.players.get('p2')!.pos)).toBeLessThan(3);
		apply(w, { t: 'away', away: true }, undefined, 'p2');
		expect(w.players.get('p2b')!.away).toBe(true);
		apply(w, { t: 'join' }, undefined, 'p2');
		expect(w.players.get('p2b')!.away).toBe(false);
		apply(w, { t: 'part' }, undefined, 'p2');
		expect([...w.players.keys()]).toEqual(['p1']);
	});

	it('the second one looks like nobody else, and has no name of a child', () => {
		const w = flatWorld();
		const first = mateFace(w);
		expect(first.color).not.toBe(p1(w).avatar.color);
		knowNames([{ ...first, name: 'Mari' }]);
		expect(mateFace(w)).not.toEqual(first);
	});

	it('neither walks out of the picture, but along its edge and back', () => {
		const w = flatWorld();
		apply(w, { t: 'pair', face });
		const [own, other] = [p1(w), w.players.get('p1b')!];
		const go = (x: number, z: number) => inPicture(w, { x, z }, own, other);
		other.pos = [0, 0, 0];
		own.pos = [5, 0, 0];
		expect(go(1, 0)).toEqual({ x: 1, z: 0 });
		own.pos = [LEASH + 1, 0, 0];
		expect(go(1, 0).x).toBeCloseTo(0);
		expect(go(0.6, 0.8).z).toBeCloseTo(0.8);
		expect(go(-1, 0)).toEqual({ x: -1, z: 0 });
		w.race = {} as typeof w.race; // the race has a picture of its own, and the other one waits at home
		expect(go(1, 0)).toEqual({ x: 1, z: 0 });
	});
});
