import { expect, test, type Page } from '@playwright/test';

// The first five minutes (doc/plan/02-child-experience.md › D), played with taps only.

const stepOf = (page: Page) => page.evaluate(() => window.robi.view.intro?.step ?? null);
const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.filter((b) => b >= 1 && b <= 48).length);
const HUD = [
	'catalog-button',
	'build-button',
	'undo-button',
	'stop-button',
	'face-kopp',
	'race-button'
];
let shot = 0;
const snap = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/intro/${String(shot++).padStart(2, '0')}-${name}.png` });

async function open(page: Page, address: string) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(address);
	return errors;
}

/** The avatar picker: a colour, then a figure. */
async function chooseAvatar(page: Page) {
	await expect(page.getByTestId('avatar-picker').locator('img').first()).toBeVisible({
		timeout: 120_000
	});
	await snap(page, 'avatar');
	await page.getByTestId('avatar-color-5').click();
	await page.getByTestId('avatar-look-1').click();
	await page.waitForFunction(() => window.robi?.world);
}

/** A tap where the pointing hand points. */
async function tapHand(page: Page) {
	const box = await page.getByTestId('intro-hand').boundingBox();
	if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** Taps the ground near the avatar until one more block stands. */
async function placeBlock(page: Page) {
	const { width, height } = page.viewportSize()!;
	const n = await blocks(page);
	for (let spot = 0; (await blocks(page)) === n; spot++) {
		expect(spot).toBeLessThan(30);
		await page.mouse.click(
			width * 0.5 + (spot % 7) * 40 - 120,
			height * 0.62 + (Math.floor(spot / 7) % 4) * 25
		);
		await page.waitForTimeout(150);
	}
}

/** Taps the hand until the intro is at the next step. */
async function follow(page: Page, until: string | null, timeout: number) {
	await expect
		.poll(
			async () => ((await stepOf(page)) === until ? until : (await tapHand(page), stepOf(page))),
			{
				timeout,
				intervals: [1500]
			}
		)
		.toBe(until);
}

test('a fresh world plays the first five minutes with taps only, one control at a time', async ({
	page
}) => {
	test.setTimeout(2_400_000); // software WebGL is slow: a frame can take a second
	const errors = await open(page, '/?test&intro');
	await chooseAvatar(page);
	expect(await page.evaluate(() => window.robi.world.players.get('p1')!.avatar)).toEqual({
		look: 1,
		color: 5
	});
	for (const id of HUD) await expect(page.getByTestId(id)).toHaveCount(0);
	await page.waitForTimeout(2000);
	await snap(page, 'fly-in');

	await expect.poll(() => stepOf(page), { timeout: 120_000 }).toBe('walk');
	await expect(page.getByTestId('intro-hand')).toBeVisible();
	await snap(page, 'walk');
	await follow(page, 'choose', 240_000); // control 1: walk

	await expect(page.getByTestId('intro-card-house')).toBeVisible();
	await snap(page, 'cards');
	await page.getByTestId('intro-card-house').click();
	await expect(page.getByTestId('intro-card-house')).toHaveCount(0);
	await page.waitForTimeout(3000);
	await snap(page, 'kopp-builds');
	await expect.poll(() => stepOf(page), { timeout: 600_000 }).toBe('blocks');

	// Control 2: the 🧱 button, alone.
	await expect(page.getByTestId('build-button')).toBeVisible();
	for (const id of HUD.filter((id) => id !== 'build-button'))
		await expect(page.getByTestId(id)).toHaveCount(0);
	await snap(page, 'build-button');
	await page.getByTestId('build-button').click();
	for (let i = 0; i < 3; i++) await placeBlock(page);
	await expect.poll(() => stepOf(page)).toBe('color');
	await expect(page.getByTestId('swatch-6')).toBeVisible(); // the colour wheel opened
	await snap(page, 'colors');
	await page.getByTestId('swatch-6').click();
	await placeBlock(page);

	// Control 3: tap an object. Tilk's bed glows.
	await expect.poll(() => stepOf(page), { timeout: 120_000 }).toBe('tilk');
	await page.waitForTimeout(1500);
	await snap(page, 'tilk');
	await follow(page, 'piilu', 240_000);
	await snap(page, 'carrots');

	// Piilu leads the way to the chest: the hand is on the chest, or on Piilu while it is out of sight.
	await follow(page, 'order', 900_000);
	await snap(page, 'trampoline');

	// Directing a robot: the builder opens with Kopp chosen.
	await expect(page.getByTestId('builder')).toBeVisible();
	await page.getByTestId('job-build').click();
	await page.getByTestId('thing-tower').click();
	await page.getByTestId('builder-ok').click();
	await page.getByTestId('preview-ok').click();
	await expect.poll(() => stepOf(page)).toBe(null);
	for (const id of HUD) await expect(page.getByTestId(id)).toBeVisible();
	await page.waitForTimeout(3000);
	await snap(page, 'free-play');
	expect(errors).toEqual([]);
});

test('a child who does nothing still moves on: Kopp walks over after 20 seconds', async ({
	page
}) => {
	test.setTimeout(600_000);
	const errors = await open(page, '/?test&intro');
	await chooseAvatar(page);
	await expect.poll(() => stepOf(page), { timeout: 120_000 }).toBe('walk');
	const start = await page.evaluate(() => [...window.robi.world.players.get('p1')!.pos]);
	// A fast clock: the 20 seconds are nearly over.
	await page.evaluate(() => void (window.robi.world.intro!.wait = 19 * 20));
	await expect(page.getByTestId('bubble')).toContainText('Ma tulen ise', { timeout: 120_000 });
	await expect.poll(() => stepOf(page), { timeout: 240_000 }).toBe('choose');
	expect(await page.evaluate(() => [...window.robi.world.players.get('p1')!.pos])).toEqual(start); // the child stayed
	expect(errors).toEqual([]);
});

test('reloading in the middle of the intro carries on at the same step', async ({ page }) => {
	test.setTimeout(600_000);
	const name = `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const errors = await open(page, `/?test&intro&world=${name}`);
	await chooseAvatar(page);
	await expect.poll(() => stepOf(page), { timeout: 120_000 }).toBe('walk');
	await page.evaluate(() => window.robi.save());
	await page.reload();
	await page.waitForFunction(() => window.robi?.world);
	await expect(page.getByTestId('avatar-picker')).toHaveCount(0);
	expect(await stepOf(page)).toBe('walk');
	expect(await page.evaluate(() => window.robi.world.players.get('p1')!.avatar)).toEqual({
		look: 1,
		color: 5
	});
	await expect(page.getByTestId('bubble')).toContainText('Tule minu juurde', { timeout: 120_000 });
	await expect(page.getByTestId('build-button')).toHaveCount(0);
	expect(errors).toEqual([]);
});
