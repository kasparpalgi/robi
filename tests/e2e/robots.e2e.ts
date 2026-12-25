import { expect, test, type Page } from '@playwright/test';
import { build } from './order.ts';

// Kopp builds a house from the command builder, Piilu brings the blocks and Tilk plants flowers.

const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.filter((b) => b >= 1 && b <= 48).length);
const queues = (page: Page) =>
	page.evaluate(() => window.robi.world.robots.map((r) => r.queue.map((j) => j.cap).join()));
const flowers = (page: Page) =>
	page.evaluate(
		() => [...window.robi.world.objects.values()].filter((o) => o.defId === 'flower').length
	);

async function open(page: Page, address: string) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(address);
	await page.waitForFunction(() => window.robi?.world);
	return errors;
}

test('Kopp builds a house row by row with Piilu and Tilk, and one ↶ takes it away', async ({
	page
}) => {
	test.setTimeout(900_000); // software WebGL is slow, and the pictures slow it more
	const errors = await open(page, '/?test');
	await page.waitForTimeout(1000);
	// A picture every 2 seconds, for the GIF; a screenshot slows the software renderer down.
	let frame = 0;
	let last = 0;
	const snap = async () => {
		if (Date.now() - last < 2000) return page.waitForTimeout(200);
		last = Date.now();
		await page.screenshot({
			path: `test-results/robot-build/${String(frame++).padStart(3, '0')}.png`
		});
	};
	await snap();
	await build(page, 'house');
	expect(await queues(page)).toEqual(['build', 'plant', 'transport']);

	// Piilu brings the blocks first; Kopp builds only after that.
	while ((await queues(page))[2] !== '') {
		expect(await blocks(page)).toBe(0);
		await snap();
	}
	let before = 0;
	for (;;) {
		const planted = await flowers(page); // before the question whether Kopp still builds: he may finish in between
		if ((await queues(page))[0] === '') break;
		const now = await blocks(page);
		expect(now).toBeGreaterThanOrEqual(before); // it only grows
		expect(planted).toBe(0); // Tilk waits for Kopp
		before = now;
		await snap();
	}
	const house = await blocks(page);
	expect(house).toBeGreaterThan(100);
	while ((await queues(page))[1] !== '') await snap();
	expect(await flowers(page)).toBeGreaterThan(3);
	for (let i = 0; i < 3; i++) {
		last = 0;
		await snap();
	}

	await page.getByTestId('undo-button').click();
	await expect.poll(() => blocks(page)).toBe(0);
	expect(await flowers(page)).toBe(0);
	last = 0;
	await snap();
	expect(errors).toEqual([]);
});

test('✋ stops every robot mid-build, and a reload mid-build carries on', async ({ page }) => {
	test.setTimeout(600_000);
	const name = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const errors = await open(page, `/?test&world=${name}`);
	await build(page, 'tower');
	await expect.poll(() => blocks(page), { timeout: 60_000 }).toBeGreaterThanOrEqual(20);
	await page.evaluate(() => window.robi.save());
	const saved = await blocks(page);

	// The page saves once more as it goes, so it comes back with at least that much.
	await page.reload();
	await page.waitForFunction(() => window.robi?.world);
	const back = await blocks(page);
	expect(back).toBeGreaterThanOrEqual(saved);
	const kopp = await page.evaluate(() => window.robi.world.robots[0].queue[0]);
	expect(kopp).toMatchObject({ cap: 'build' });
	expect(kopp.step).toBeGreaterThanOrEqual(saved);
	await expect.poll(() => blocks(page), { timeout: 60_000 }).toBeGreaterThan(back + 10);

	await page.getByTestId('stop-button').click();
	expect(await queues(page)).toEqual(['', '', '']);
	const stopped = await blocks(page);
	await page.waitForTimeout(1500);
	expect(await blocks(page)).toBe(stopped); // what was built stays, and nothing more comes
	expect(stopped).toBeGreaterThan(back);
	expect(errors).toEqual([]);
});
