import { expect, test, type Page } from '@playwright/test';

// The race against Kopp (sim/race.ts), with taps only: one won, one lost, one left in the middle.
// Software WebGL is slow, so the waits are long.

async function open(page: Page, address = '/?test') {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(address);
	await page.waitForFunction(() => window.robi?.world);
	return errors;
}
/** Every block and object of the island (a save sorts the objects by id). */
const island = (page: Page) =>
	page.evaluate(() => {
		const { blocks, objects } = window.robi.world;
		const sorted = [...objects.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
		let hash = 0;
		for (const b of blocks) hash = (hash * 31 + b) | 0;
		return JSON.stringify([hash, sorted]);
	});
const step = (page: Page) => page.evaluate(() => window.robi.world.race?.step ?? null);
async function start(page: Page) {
	await page.getByTestId('race-button').click();
	await expect(page.getByTestId('challenge')).toBeVisible();
	await page.getByTestId('level-0').click();
	await expect(page.getByTestId('build-button')).toHaveCount(0); // nothing else to press
	await expect.poll(() => step(page), { timeout: 120_000 }).toBe('run');
}

test('a child wins by tapping where the hand points, and the island is as it was', async ({
	page
}) => {
	test.setTimeout(900_000);
	const errors = await open(page);
	const before = await island(page);
	await page.getByTestId('race-button').click();
	await expect(page.getByTestId('challenge-goal')).toBeVisible({ timeout: 60_000 }); // the picture
	await expect(page.getByTestId('bubble')).toContainText('Kes ehitab torni enne valmis?');
	await page.getByTestId('level-1').click(); // still closed
	expect(await step(page)).toBeNull();
	await page.screenshot({ path: 'test-results/race/card.png' });
	await page.getByTestId('race-button').click();
	await start(page);

	await expect
		.poll(
			async () => {
				const hand = page.getByTestId('intro-hand'); // gone once the race is over
				const box = await hand.boundingBox({ timeout: 1000 }).catch(() => null);
				if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
				return step(page);
			},
			{ timeout: 600_000, intervals: [200] }
		)
		.not.toBe('run');
	await expect(page.getByTestId('race-won')).toBeVisible();
	await expect(page.getByTestId('race-bar-0')).toHaveAttribute('data-done', '4');
	await page.screenshot({ path: 'test-results/race/won.png' });
	await expect.poll(() => step(page), { timeout: 120_000 }).toBeNull(); // the towers go by themselves
	expect(await island(page)).toBe(before);
	await expect(page.getByTestId('race-next')).toBeVisible(); // ⭐⭐ is open now
	await page.getByTestId('race-leave').click();
	await expect(page.getByTestId('build-button')).toBeVisible();
	expect(errors).toEqual([]);
});

test('a child who loses can start again at once, or leave, and nothing has changed', async ({
	page
}) => {
	test.setTimeout(600_000);
	const errors = await open(page);
	const before = await island(page);
	await start(page);
	await page.evaluate(() => void (window.robi.world.race!.speed = 8)); // so that it is over soon
	await expect(page.getByTestId('race-lost')).toBeVisible({ timeout: 300_000 });
	await page.screenshot({ path: 'test-results/race/lost.png' });
	await page.getByTestId('race-again').click();
	await expect(page.getByTestId('race-lost')).toHaveCount(0);
	expect(await step(page)).toBe('count');
	await page.getByTestId('race-leave').click();
	expect(await step(page)).toBeNull();
	expect(await island(page)).toBe(before);
	await expect(page.getByTestId('build-button')).toBeVisible();
	expect(errors).toEqual([]);
});

test('a reload in the middle of a race brings the island back without it', async ({ page }) => {
	test.setTimeout(600_000);
	const name = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const errors = await open(page, `/?test&world=${name}`);
	const before = await island(page);
	await start(page);
	expect(await island(page)).not.toBe(before);
	await page.evaluate(() => window.robi.save());
	await page.reload();
	await page.waitForFunction(() => window.robi?.world);
	expect(await step(page)).toBeNull();
	expect(await island(page)).toBe(before);
	expect(errors).toEqual([]);
});
