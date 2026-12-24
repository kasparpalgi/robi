import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { load } from '#lib/sim/serialize.ts';

// Two computers with the same island open (lib/together.ts): the second one is a visitor, and they race.

async function open(page: Page, world: string) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(`/?test&together&world=${world}`);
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

test('a visitor races the child on another computer, and only the child keeps the island', async ({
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

	errors.push(...(await open(friend, world)));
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

/** A block of its own high in the air, for each x. */
const build = (page: Page, x: number) =>
	page.evaluate((x) => window.robi.apply({ t: 'placeBlock', at: [x, 20, 10], block: 5 }).ok, x);
const built = (blocks: Uint8Array | number[]) =>
	[10, 11, 12, 13].filter((x) => blocks[x + 64 * (10 + 64 * 20)] === 5);
const seen = async (page: Page) =>
	built(await page.evaluate(() => Array.from(window.robi.world.blocks)));

test('a computer that was asleep does not save over what was built on the other one meanwhile', async ({
	browser
}) => {
	test.setTimeout(240_000);
	const world = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const [one, two] = [await browser.newContext(), await browser.newContext()];
	const [first, second] = [await one.newPage(), await two.newPage()];
	const errors = await open(first, world);
	await ready(first);
	expect(await build(first, 10)).toBe(true);
	await first.evaluate(() => window.robi.save());
	errors.push(...(await open(second, world)));
	await second.getByTestId('avatar-look-4').click({ timeout: 60_000 });
	await ready(second);
	await expect(second.getByTestId('bubble')).toContainText('teises arvutis');
	await second.screenshot({ path: 'test-results/together/visitor.png' });

	// The first one falls asleep with something not saved yet. The second one gets the island.
	await one.setOffline(true);
	expect(await build(first, 11)).toBe(true);
	await expect(second.getByTestId('build-button')).toBeVisible({ timeout: 90_000 });
	await ready(second);
	expect(await seen(second)).toEqual([10]);
	expect(await build(second, 12)).toBe(true);
	await second.evaluate(() => window.robi.save());

	// It wakes up and saves. That is refused, and it is a visitor now, on the island as the second one has built it.
	await one.setOffline(false);
	await first.getByTestId('avatar-look-1').click({ timeout: 60_000 });
	await ready(first);
	await expect(first.getByTestId('build-button')).toHaveCount(0);
	expect(await seen(first)).toEqual([10, 12]);

	// What it had built is a copy that the parent can take back.
	const copies = (await (await one.request.get(`/api/world/snapshots?id=${world}`)).json()).filter(
		(d: string) => d.includes('T')
	);
	expect(copies).toHaveLength(1);
	const save = join(process.env.ROBI_E2E_DIR!, 'worlds', world, 'snapshots', `${copies[0]}.json`);
	expect(built(load(JSON.parse(readFileSync(save, 'utf8'))).blocks)).toEqual([10, 11]);

	// The second one closes, and the first one gets the island and builds on.
	await two.close();
	await expect(first.getByTestId('build-button')).toBeVisible({ timeout: 90_000 });
	await ready(first);
	expect(await build(first, 13)).toBe(true);
	await first.evaluate(() => window.robi.save());
	await first.reload();
	await ready(first);
	expect(await seen(first)).toEqual([10, 12, 13]);
	expect(errors).toEqual([]);
	await one.close();
});
