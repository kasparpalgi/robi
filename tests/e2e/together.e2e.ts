import { readFileSync } from 'node:fs';
import { join as path } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { load } from '#lib/sim/serialize.ts';

// Two computers with the same island open (lib/together.ts). A guest looks and races. Two of the family play on it together.

async function open(page: Page, world: string, visit = '') {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(`/?test&together&world=${world}${visit}`);
	return errors;
}
const ready = (page: Page) => page.waitForFunction(() => window.robi?.world);
const race = (page: Page) =>
	page.evaluate(() => {
		const r = window.robi.world.race;
		return r && { step: r.step, friend: r.friend?.pos[2], winner: r.winner };
	});
const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.filter((b) => b >= 1 && b <= 48).length);

test('a guest races the child on another computer, and only the child keeps the island', async ({
	browser
}) => {
	test.setTimeout(600_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, friend] = [await one.newPage(), await two.newPage()];
	const errors = await open(child, world);
	await ready(child);
	await child.evaluate(() => {
		const [x, , z] = window.robi.world.players.get('p1')!.pos;
		window.robi.apply({
			t: 'placeBlock',
			at: [Math.floor(x) + 2, 3, Math.floor(z)],
			block: 5
		});
	});
	await child.evaluate(() => window.robi.save());

	errors.push(...(await open(friend, world, '&visit')));
	await friend.getByTestId('avatar-look-4').click({ timeout: 60_000 });
	await ready(friend);
	await expect(friend.getByTestId('race-button')).toBeVisible();
	for (const id of ['build-button', 'catalog-button', 'face-kopp', 'idea-button', 'undo-button'])
		await expect(friend.getByTestId(id)).toHaveCount(0);
	expect(await blocks(friend)).toBe(1); // the same island

	// The child asks, with ⭐, and the friend takes ⭐⭐.
	await child.getByTestId('race-button').click();
	await child.getByTestId('against-friend').click();
	await child.getByTestId('race-carrots').click();
	await child.screenshot({ path: 'test-results/together/card.png' });
	await child.getByTestId('race-carrots').click();
	await expect(child.getByTestId('friend-waiting')).toBeVisible();
	await friend.getByTestId('stars-2').click();
	await friend.screenshot({ path: 'test-results/together/invite.png' });
	await friend.getByTestId('friend-yes').click();
	for (const page of [child, friend])
		await expect.poll(async () => (await race(page))?.step, { timeout: 120_000 }).toBe('run');

	// Both run at once: the child holds a key, and sees the friend, who taps where the hand points.
	const from = (await race(child))!.friend!;
	await child.keyboard.down('ArrowUp');
	const tap = async () => {
		const box = await friend
			.getByTestId('intro-hand')
			.boundingBox({ timeout: 1000 })
			.catch(() => null);
		if (box) await friend.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
		return (await race(friend))?.step;
	};
	await expect
		.poll(async () => (await tap(), Math.abs((await race(child))!.friend! - from)), {
			timeout: 120_000,
			intervals: [200]
		})
		.toBeGreaterThan(1);
	await child.screenshot({ path: 'test-results/together/race.png' });
	expect((await race(friend))!.friend).toBeLessThan(from); // the child runs on the friend's screen too
	await child.keyboard.up('ArrowUp');
	await expect.poll(tap, { timeout: 300_000, intervals: [200] }).not.toBe('run');

	await expect(friend.getByTestId('race-won')).toBeVisible();
	await expect(child.getByTestId('race-lost')).toBeVisible();
	await friend.screenshot({ path: 'test-results/together/won.png' });
	await expect(friend.getByTestId('race-bar-0')).toHaveAttribute('data-done', '7');
	await expect(child.getByTestId('race-bar-1')).toHaveAttribute('data-done', '7');

	// 🔁 asks the friend again, who says no this time.
	await child.getByTestId('race-again').click();
	await friend.getByTestId('friend-no').click();
	await expect(child.getByTestId('friend-waiting')).toHaveCount(0);
	await expect(child.getByTestId('build-button')).toBeVisible();
	expect(await blocks(child)).toBe(1);
	const { challenge } = await child.evaluate(() => window.robi.world);
	expect(challenge.carrots).toMatchObject({ won: 0, losses: 0 });

	// What a visitor does is not saved, and a reload does not cost the child its island.
	await friend.evaluate(() => window.robi.save());
	await child.reload();
	await ready(child);
	await expect(child.getByTestId('build-button')).toBeVisible();
	expect(await blocks(child)).toBe(1);
	expect(errors).toEqual([]);
	await one.close();
	await two.close();
});

/** A block of its own high in the air, for each x. On a shared island the answer comes from the server. */
const build = (page: Page, x: number) =>
	page.evaluate(
		async (x) => (await window.robi.apply({ t: 'placeBlock', at: [x, 20, 10], block: 5 })).ok,
		x
	);
const built = (blocks: Uint8Array | number[]) =>
	Array.from({ length: 24 }, (_, i) => i + 10).filter((x) => blocks[x + 64 * (10 + 64 * 20)] === 5);
const seen = async (page: Page) =>
	built(await page.evaluate(() => Array.from(window.robi.world.blocks)));
const players = (page: Page) => page.evaluate(() => [...window.robi.world.players.keys()]);
const TOGETHER = 60_000; // ms: software WebGL is slow

/** The second one of the family comes, and chooses an avatar. */
async function join(page: Page, world: string) {
	const errors = await open(page, world);
	await page.getByTestId('avatar-look-4').click({ timeout: 60_000 });
	await ready(page);
	return errors;
}

test('two of the family build on the same island at the same time, and it is there after a reload', async ({
	browser
}) => {
	test.setTimeout(400_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, parent] = [await one.newPage(), await two.newPage()];
	const errors = await open(child, world);
	await ready(child);
	expect(await build(child, 10)).toBe(true); // not saved yet
	errors.push(...(await join(parent, world)));
	await expect(parent.getByTestId('build-button')).toBeVisible();
	expect(await seen(parent)).toEqual([10]);
	await expect.poll(() => players(child), { timeout: TOGETHER }).toEqual(['p1', 'p2']);

	// Both at once.
	const all = Array.from({ length: 11 }, (_, i) => i + 10);
	const answers = await Promise.all(all.slice(1).map((x) => build(x % 2 ? child : parent, x)));
	expect(answers.every(Boolean)).toBe(true);
	for (const page of [child, parent])
		await expect.poll(() => seen(page), { timeout: TOGETHER }).toEqual(all);

	// The parent walks, and the child sees it.
	const place = (page: Page) =>
		page.evaluate(() => [...window.robi.world.players.get('p2')!.pos]).then(([x, , z]) => [x, z]);
	const start = await place(child);
	await parent.keyboard.down('ArrowDown');
	await expect
		.poll(async () => (await place(child)).some((v, i) => Math.abs(v - start[i]) > 1), {
			timeout: TOGETHER
		})
		.toBe(true);
	await child.screenshot({ path: 'test-results/together/child.png' });
	await parent.keyboard.up('ArrowDown');
	await parent.screenshot({ path: 'test-results/together/parent.png' });

	// The child's page is opened again: it is the same player, with no avatar to choose. The parent has kept the island.
	await child.reload();
	await ready(child);
	await expect(child.getByTestId('build-button')).toBeVisible();
	expect(await seen(child)).toEqual(all);
	expect(await build(child, 21)).toBe(true);
	await expect.poll(() => seen(parent), { timeout: TOGETHER }).toEqual([...all, 21]);

	// Both close, and it was saved.
	await child.close();
	expect(await build(parent, 22)).toBe(true);
	await parent.evaluate(() => window.robi.save());
	await parent.close();
	const later = await one.newPage();
	errors.push(...(await open(later, world)));
	await ready(later);
	expect(await seen(later)).toEqual([...all, 21, 22]);
	expect(await players(later)).toEqual(['p1']);
	expect(errors).toEqual([]);
	await one.close();
	await two.close();
});

test('a computer that was asleep comes back to the island as it is now, with what it had built meanwhile', async ({
	browser
}) => {
	test.setTimeout(400_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [first, second] = [await one.newPage(), await two.newPage()];
	const errors = await open(first, world);
	await ready(first);
	expect(await build(first, 10)).toBe(true);
	errors.push(...(await join(second, world)));
	expect(await seen(second)).toEqual([10]);

	// The first one loses the network. It builds on, and the second one has the island now, and saves it.
	await one.setOffline(true);
	void build(first, 11).catch(() => {});
	await expect.poll(() => seen(first), { timeout: 90_000 }).toEqual([10, 11]);
	expect(await build(second, 12)).toBe(true);
	const file = path(process.env.ROBI_E2E_DIR!, 'worlds', world, 'world.json');
	const saved = async () => {
		await second.evaluate(() => window.robi.save());
		return built(load(JSON.parse(readFileSync(file, 'utf8'))).blocks);
	};
	await expect.poll(saved, { timeout: 90_000 }).toEqual([10, 12]);

	// It is back: nothing is lost, and nothing had to be put aside.
	await one.setOffline(false);
	for (const page of [first, second])
		await expect.poll(() => seen(page), { timeout: 90_000 }).toEqual([10, 11, 12]);
	const copies: string[] = await (await one.request.get(`/api/world/snapshots?id=${world}`)).json();
	expect(copies.filter((d) => d.includes('T'))).toEqual([]);

	// The second one closes, and the first one has the island again.
	await two.close();
	await expect.poll(() => players(first), { timeout: 90_000 }).toEqual(['p1']);
	expect(await build(first, 13)).toBe(true);
	await expect
		.poll(async () => {
			await first.evaluate(() => window.robi.save());
			return built(load(JSON.parse(readFileSync(file, 'utf8'))).blocks);
		})
		.toEqual([10, 11, 12, 13]);
	expect(errors).toEqual([]);
	await one.close();
});

test('removing the other one’s block asks them: ✖ leaves it, and ✔ takes it', async ({
	browser
}) => {
	test.setTimeout(400_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [child, parent] = [await one.newPage(), await two.newPage()];
	const errors = await open(child, world);
	await ready(child);
	errors.push(...(await join(parent, world)));
	await expect.poll(() => players(child), { timeout: TOGETHER }).toEqual(['p1', 'p2']);
	expect(await build(child, 10)).toBe(true);
	await expect.poll(() => seen(parent), { timeout: TOGETHER }).toEqual([10]);
	const erase = () =>
		parent.evaluate(() => window.robi.apply({ t: 'removeBlock', at: [10, 20, 10] }));

	// ↶ of the parent leaves the child's block.
	expect(await parent.evaluate(() => window.robi.apply({ t: 'undo' }))).toMatchObject({
		reason: 'nothingToUndo'
	});

	expect(await erase()).toEqual({ ok: false, reason: 'asking' });
	await expect(parent.getByTestId('ask-waiting')).toBeVisible();
	await expect(child.getByTestId('ask-card')).toBeVisible({ timeout: TOGETHER });
	await child.screenshot({ path: 'test-results/together/asked.png' });
	await parent.screenshot({ path: 'test-results/together/asking.png' });
	await child.getByTestId('ask-no').click();
	for (const page of [child, parent])
		await expect(page.getByTestId(/^ask-(card|waiting)$/)).toHaveCount(0, { timeout: TOGETHER });
	for (const page of [child, parent]) expect(await seen(page)).toEqual([10]);

	expect(await erase()).toEqual({ ok: false, reason: 'asking' });
	await child.getByTestId('ask-yes').click({ timeout: TOGETHER });
	for (const page of [child, parent])
		await expect.poll(() => seen(page), { timeout: TOGETHER }).toEqual([]);
	await expect(parent.getByTestId('ask-waiting')).toHaveCount(0);
	expect(errors).toEqual([]);
	await one.close();
	await two.close();
});
