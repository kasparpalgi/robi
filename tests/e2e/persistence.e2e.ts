import { expect, test, type Page } from '@playwright/test';

const world = () => `e2e-${Math.random().toString(36).slice(2, 10)}`;
const ours = (name: string) => `/api/world?id=${name}`;

async function open(page: Page, name: string) {
	await page.goto(`/?test&world=${name}`);
	await page.waitForFunction(() => window.robi?.world);
}
const saved = (page: Page, name: string) =>
	page.evaluate(async (u) => (await fetch(u)).status, ours(name));
const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.filter((b) => b >= 1 && b <= 48).length);
const build = (page: Page) =>
	page.evaluate(() => {
		const [x, , z] = window.robi.world.players.get('p1')!.pos;
		return window.robi.apply({
			t: 'placeBlock',
			at: [Math.floor(x) + 2, 3, Math.floor(z)],
			block: 5
		});
	});

test('what a child built is still there after a reload', async ({ page }) => {
	const name = world();
	await open(page, name);
	expect(await blocks(page)).toBe(0);
	expect((await build(page)).ok).toBe(true);
	await page.evaluate(() => window.robi.save());
	await page.reload();
	await page.waitForFunction(() => window.robi?.world);
	expect(await blocks(page)).toBe(1);
});

test('the game keeps running with the server away, and saves when it is back', async ({ page }) => {
	const name = world();
	await open(page, name);
	const stored = () =>
		page.evaluate(
			async (u) => ((await (await fetch(u)).json()) as { blocks: string }).blocks,
			ours(name)
		);
	await expect.poll(() => saved(page, name)).toBe(200);
	const before = await stored();
	await page.route('**/api/world?*', (route) => route.abort());
	expect((await build(page)).ok).toBe(true);
	await page.evaluate(() => window.robi.save());
	await page.waitForTimeout(500);
	expect(await blocks(page)).toBe(1); // still playing
	await page.unroute('**/api/world?*');
	// The retry comes within 5 seconds.
	await expect.poll(stored, { timeout: 15_000 }).not.toBe(before);
	await page.reload();
	await page.waitForFunction(() => window.robi?.world);
	expect(await blocks(page)).toBe(1);
	expect(await saved(page, name)).toBe(200);
});
