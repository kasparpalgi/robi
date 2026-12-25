import { expect, test, type Page } from '@playwright/test';

// The living island (`?life` turns it on in a test world): the evening, and a treasure hunt with Piilu.

const HOUR = 500; // ticks
async function open(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto('/?test&life');
	await page.waitForFunction(() => window.robi?.world);
	return errors;
}
const setHour = (page: Page, hour: number) =>
	page.evaluate((t) => void (window.robi.world.time = t), hour * HOUR);
const robots = (page: Page) =>
	page.evaluate(() => window.robi.world.robots.map((r) => r.activity).join());

test('night falls: the lamps light up and the robots go to the charging station', async ({
	page
}) => {
	test.setTimeout(300_000);
	const errors = await open(page);
	await page.evaluate(() => {
		const put = (def: string, at: number[]) =>
			window.robi.apply({ t: 'placeObject', def, at, rot: 0, size: 'M', colors: [] });
		put('lamp', [30, 3, 28]);
		put('lamp', [24, 3, 30]);
		put('window', [29, 3, 26]);
		put('coop', [34, 3, 26]);
	});
	await setHour(page, 19.3);
	// Frames for the GIF. A screenshot slows the software renderer down, so not too many.
	let frame = 0;
	const snap = () =>
		page.screenshot({ path: `test-results/night/${String(frame++).padStart(3, '0')}.png` });
	const lamps = () =>
		page.evaluate(() =>
			[...window.robi.world.objects.values()]
				.filter((o) => o.defId === 'lamp' || o.defId === 'window')
				.every((o) => o.state?.on)
		);
	expect(await lamps()).toBe(false);
	await expect
		.poll(async () => (await snap(), robots(page)), { timeout: 200_000, intervals: [700] })
		.toBe('charging,charging,charging');
	expect(await lamps()).toBe(true);
	const { width, height } = page.viewportSize()!;
	await page.getByTestId('look-button').click();
	await page.mouse.move(width / 2, height / 2);
	await page.mouse.down(); // look up at the stars
	await page.mouse.move(width / 2, height / 2 - 120, { steps: 8 });
	await page.mouse.up();
	for (let i = 0; i < 4; i++) {
		await page.waitForTimeout(700);
		await snap();
	}
	expect(await page.evaluate(() => window.robi.world.animals.map((a) => a.kind).sort())).toEqual([
		'frog',
		'hen',
		'hen'
	]);
	expect(errors).toEqual([]);
});

test('Piilu leads the child to a treasure, and opening it unlocks the trampoline in 🎠', async ({
	page
}) => {
	test.setTimeout(300_000);
	const errors = await open(page);
	const card = page.getByTestId('card-trampoline');
	const showCard = async () => {
		await page.getByTestId('catalog-button').click();
		await page.getByTestId('tab-mänguväljak').click();
	};
	await showCard();
	await expect(card).toHaveClass(/locked/);
	await card.click(); // it stays shut, and nothing is picked
	expect(await page.evaluate(() => window.robi.view.tool)).toBe('walk');
	await page.screenshot({ path: 'test-results/life-locked.png' });
	await page.getByTestId('catalog-button').click();

	await setHour(page, 8.95);
	const step = () =>
		page.evaluate(() => {
			const job = window.robi.world.robots[2].queue[0];
			return job?.args.treasure === 'trampoline' ? job.step : -1;
		});
	await expect.poll(step, { timeout: 120_000 }).toBe(2); // it has fetched the child, and leads
	await expect(page.getByTestId('bubble')).toBeVisible();
	// The child follows Piilu to the chest.
	let polls = 0;
	await expect
		.poll(
			async () => {
				await page.evaluate(() => {
					const { world, apply } = window.robi;
					apply({ t: 'walkTo', at: world.robots[2].pos.map((v) => Math.floor(v + 1e-6)) });
				});
				if (++polls === 8) await page.screenshot({ path: 'test-results/life-lead.png' });
				return step();
			},
			{ timeout: 120_000, intervals: [500] }
		)
		.toBe(3);
	await page.evaluate(() => window.robi.tapObject('chest-trampoline'));
	await expect
		.poll(() => page.evaluate(() => window.robi.view.locked), { timeout: 30_000 })
		.toEqual(['balloon', 'rocket', 'snowman']);
	await page.screenshot({ path: 'test-results/life-chest.png' });
	await showCard();
	await expect(card).not.toHaveClass(/locked/);
	await card.click();
	expect(await page.evaluate(() => window.robi.view.tool)).toBe('object');
	expect(errors).toEqual([]);
});
