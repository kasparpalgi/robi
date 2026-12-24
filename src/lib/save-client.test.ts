import { afterEach, expect, test, vi } from 'vitest';
import { openWorld } from './save-client.ts';
import { apply } from './sim/commands.ts';
import { p1 } from '#lib/sim/testing.ts';

afterEach(() => vi.unstubAllGlobals());

test('a change made while a save is running is stored by a flush at that moment', async () => {
	const stored: string[] = [];
	let finishFirst = () => {};
	vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {} });
	vi.stubGlobal('addEventListener', () => {});
	vi.stubGlobal('removeEventListener', () => {});
	vi.stubGlobal('fetch', async (_: string, init?: RequestInit) => {
		if (init?.method !== 'PUT') return new Response(null, { status: 204 });
		stored.push(JSON.parse(String(init.body)).blocks);
		if (stored.length === 1) await new Promise<void>((done) => (finishFirst = done));
		return new Response(null, { status: 204 });
	});
	const { world, saver } = await openWorld('main');
	await vi.waitFor(() => expect(stored).toHaveLength(1)); // the new world is on its way

	const [x, , z] = p1(world).pos;
	const at: [number, number, number] = [Math.floor(x) + 2, 3, Math.floor(z)];
	expect(apply(world, { t: 'placeBlock', at, block: 5 }).ok).toBe(true);
	const last = saver.flush();
	finishFirst();
	await last;
	saver.stop();

	expect(stored).toHaveLength(2);
	expect(stored[1]).not.toBe(stored[0]);
});
