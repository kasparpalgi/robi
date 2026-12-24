import { expect, test, type Page } from '@playwright/test';

// Robot school: a row of cards that a robot does in order, and a letter that Piilu got wrong. Taps only.

test.use({ viewport: { width: 1100, height: 700 } });

async function open(page: Page, address = '/?test') {
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(address);
	await page.waitForFunction(() => Object.keys(window.robi?.view.thumbs ?? {}).length > 0);
	return errors;
}
const shot = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/row-${name}.png` });
async function lay(page: Page, robot: string, ...cards: string[]) {
	await page.getByTestId(`face-${robot}`).click();
	await page.getByTestId('row').click();
	for (const card of cards) await page.getByTestId(card).click();
}
const beds = (page: Page) =>
	page.evaluate(() =>
		[...window.robi.world.objects.values()]
			.filter((o) => o.defId === 'carrots')
			.map((o) => Number(o.state?.stage ?? 0))
	);
const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.filter((b) => b >= 1 && b <= 48).length);

test('three cards are done in order, and swapping two of them changes what happens', async ({
	page
}) => {
	test.setTimeout(400_000);
	const errors = await open(page);
	await lay(page, 'tilk', 'card-water', 'card-carrot');
	await expect(page.getByTestId('row-start')).toBeDisabled(); // three at least
	await page.getByTestId('card-come').click();
	await shot(page, '1-cards');
	await page.getByTestId('row-start').click();
	await expect(page.getByTestId('run-0')).toHaveClass(/\bnow\b/);
	await expect(page.getByTestId('bubble')).toContainText('Enne tuleb istutada', {
		timeout: 60_000
	});
	await shot(page, '2-shrug');
	await expect(page.getByTestId('run-1')).toHaveClass(/\bnow\b/, { timeout: 60_000 });
	await shot(page, '3-running');
	// The cards come back. The bed is dry: watering came before planting.
	await expect(page.getByTestId('row-card')).toBeVisible({ timeout: 120_000 });
	expect(await beds(page)).toEqual([1]);

	await page.getByTestId('undo-button').click();
	await expect.poll(() => beds(page)).toEqual([]);
	await page.getByTestId('slot-0').click();
	await shot(page, '4-picked');
	await page.getByTestId('slot-1').click();
	await page.getByTestId('row-start').click();
	await expect(page.getByTestId('row-strip')).toBeVisible();
	await expect(page.getByTestId('row-card')).toBeVisible({ timeout: 120_000 });
	expect(await beds(page)).toEqual([2]);
	expect(errors).toEqual([]);
});

test('✋ stops the row, and the island stays as it is', async ({ page }) => {
	test.setTimeout(300_000);
	const errors = await open(page);
	await lay(page, 'kopp', 'card-tower', 'when-night', 'card-house', 'card-come');
	await expect(page.getByTestId('when-night')).toHaveCount(0); // one "kui" in a row
	await shot(page, '5-when');
	await page.getByTestId('row-start').click();
	await expect.poll(() => blocks(page), { timeout: 120_000 }).toBeGreaterThan(10);
	await page.getByTestId('stop-button').click();
	const half = await blocks(page);
	expect(await page.evaluate(() => window.robi.world.row)).toBeNull();
	await expect(page.getByTestId('row-strip')).toBeHidden();
	await page.waitForTimeout(3000);
	expect(await blocks(page)).toBe(half);
	expect(await page.evaluate(() => window.robi.world.robots.flatMap((r) => r.queue))).toEqual([]);
	expect(errors).toEqual([]);
});

test('Piilu gets a letter wrong, and the child puts it right', async ({ page }) => {
	test.setTimeout(120_000);
	const errors = await open(page, '/?test&reading');
	await page.getByTestId('look-button').click(); // sound is allowed after the first tap
	const ask = () => page.evaluate(() => window.robi.askLetter(true));
	await page.evaluate(() => {
		for (const l of 'AIUMLSN')
			window.robi.view.learning![l] = { box: 4, due: '2026-01-01', seen: 4, right: 4 };
	});
	expect(await ask()).toBe(true);
	const { letter, slip } = (await page.evaluate(() => window.robi.view.letter))!;
	const wrong = slip!.word.slice(0, slip!.at) + slip!.wrong + slip!.word.slice(slip!.at + 1);
	const word = async () => (await page.getByTestId('slip-word').innerText()).replace(/\s/g, '');
	expect(await word()).toBe(wrong);
	await expect(page.getByTestId('bubble')).toContainText('See täht on');
	await shot(page, '6-slip');
	await page.getByTestId(`letter-${letter}`).click();
	expect(await word()).toBe(slip!.word);
	await expect(page.getByTestId('bubble')).toContainText('Aitäh!');
	await expect(page.getByTestId('letter-card')).toBeHidden();
	expect(errors).toEqual([]);
});
