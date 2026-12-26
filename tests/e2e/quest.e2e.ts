import { expect, test, type Page } from '@playwright/test';

// The adventure with the animals in jam (sim/quest/), as a child plays it: 🏆, its card, taps on animals, and 💦.

const shot = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/quest/${name}.png` });
const quest = (page: Page) =>
	page.evaluate(() => {
		const { quest, album } = window.robi.world;
		return { step: quest?.step, left: quest?.animals.filter((a) => a.jam).length, album };
	});
/** Less jam: software WebGL is slow, and the simulation's own tests wash all of it. */
const thin = (page: Page) =>
	page.evaluate(() => {
		const { animals, king } = window.robi.world.quest!;
		for (const a of animals) a.jam = Math.min(a.jam, 3);
		if (king) king.jam = Math.min(king.jam, 6);
	});
async function open(page: Page, size: { width: number; height: number }) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.setViewportSize(size);
	await page.goto('/?test&life');
	await page.waitForFunction(() => window.robi?.view.thumbs.quest);
	return errors;
}
async function begin(page: Page) {
	await page.getByTestId('race-button').click();
	await page.getByTestId('quest-card').click();
	await expect(page.getByTestId('quest-start')).toBeVisible();
	await shot(page, 'card');
	await page.getByTestId('quest-card').click();
	await expect(page.getByTestId('quest')).toHaveAttribute('data-step', 'find');
}

test('the child washes the animals and the Jam King, and gets friends and a hat', async ({
	page
}) => {
	test.setTimeout(600_000);
	const errors = await open(page, { width: 1280, height: 800 });
	await begin(page);
	expect((await quest(page)).left).toBe(4);
	await page.waitForTimeout(1500);
	await shot(page, 'find');
	await thin(page);

	// A tap that has hit a tree does not take the hand away.
	await page.evaluate(() => {
		const { world, tapObject } = window.robi;
		tapObject([...world.objects.values()].find((o) => o.defId === 'tree')!.id);
	});
	await page.waitForFunction(() => window.robi.view.selected);
	await expect(page.getByTestId('intro-hand')).toBeVisible();

	// Where the hand points, a tap washes.
	const washing = () => page.evaluate(() => window.robi.view.quest?.washes);
	const tap = async () => {
		const box = await page
			.getByTestId('intro-hand')
			.boundingBox({ timeout: 1000 })
			.catch(() => null);
		if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
		return (await washing()) || (await quest(page)).left! < 4; // it may be clean before we look
	};
	await expect.poll(tap, { timeout: 60_000, intervals: [300] }).toBe(true);
	await expect.poll(async () => (await quest(page)).left, { timeout: 120_000 }).toBeLessThan(4);
	await shot(page, 'clean');

	// The rest with 💦 alone.
	let seen = false;
	const press = async () => {
		if (!(await washing()))
			await page
				.getByTestId('quest-wash')
				.click({ timeout: 2000 })
				.catch(() => {});
		const now = await quest(page);
		if (
			now.step === 'king' &&
			!seen &&
			(await page.evaluate(() => window.robi.world.quest?.king?.hop))
		) {
			seen = true;
			await shot(page, 'king');
		}
		return now.step;
	};
	await expect.poll(press, { timeout: 200_000, intervals: [400] }).toBe('king');
	await expect.poll(press, { timeout: 60_000, intervals: [400] }).toBe('king');
	await expect.poll(async () => (await press(), seen), { timeout: 60_000 }).toBe(true);
	await thin(page);
	await expect.poll(press, { timeout: 120_000, intervals: [400] }).toBe('party');
	await shot(page, 'party');

	await expect(page.getByTestId('quest-prize')).toBeVisible({ timeout: 90_000 });
	await page.getByTestId('hat-1').click();
	await shot(page, 'prize');
	await page.getByTestId('prize-ok').click();
	const { album } = await quest(page);
	expect(album.friends).toHaveLength(5);
	expect(await page.evaluate(() => window.robi.world.players.get('p1')!.hat)).toBe(1);
	expect(await page.evaluate(() => window.robi.world.animals.map((a) => a.kind))).toContain('bear');

	// 🎩 has it too, and says which ones need more stars.
	await page.getByTestId('race-button').click();
	await page.getByTestId('hats-button').click();
	await expect(page.getByTestId('hat-1')).toHaveAttribute('data-open', 'true');
	await expect(page.getByTestId('hat-6')).toHaveAttribute('data-open', 'false');
	await shot(page, 'hats');
	await page.getByTestId('hats-close').click();
	expect(errors).toEqual([]);
});

test('on a phone everything fits, and ✖ ends it with nothing lost', async ({ page }) => {
	test.setTimeout(300_000);
	const errors = await open(page, { width: 844, height: 390 });
	await begin(page);
	await page.getByTestId('quest-wash').click();
	await page.waitForTimeout(1500);
	await shot(page, 'phone');
	for (const id of ['quest', 'quest-wash', 'quest-leave']) {
		const box = (await page.getByTestId(id).boundingBox())!;
		expect(box.x).toBeGreaterThanOrEqual(0);
		expect(box.y).toBeGreaterThanOrEqual(0);
		expect(box.x + box.width).toBeLessThanOrEqual(844);
		expect(box.y + box.height).toBeLessThanOrEqual(390);
	}
	await page.getByTestId('quest-leave').click();
	await expect(page.getByTestId('quest')).toHaveCount(0);
	await page.getByTestId('race-button').click();
	await page.getByTestId('hats-button').click();
	await expect(page.getByTestId('hats-close')).toBeInViewport({ ratio: 1 });
	await shot(page, 'phone-hats');
	await page.getByTestId('hats-close').click();
	expect((await quest(page)).step).toBeUndefined();
	expect(errors).toEqual([]);
});
