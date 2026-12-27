import { expect, test, type Page } from '@playwright/test';

// The races against the robots (sim/race.ts), with taps only: each one won, one lost, one left in the middle.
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
async function start(page: Page, kind = 'tower') {
	await page.getByTestId('race-button').click();
	const card = page.getByTestId(`race-${kind}`);
	await expect(page.getByTestId('challenge')).toBeVisible();
	if (kind !== 'tower') await card.click(); // the first one is chosen already
	await expect(card.getByTestId('race-start')).toBeVisible();
	await card.click();
	if (kind === 'rally') await page.getByTestId('garage-start').click(); // first the garage
	await expect(page.getByTestId('build-button')).toHaveCount(0); // nothing else to press
	await expect.poll(() => step(page), { timeout: 120_000 }).toBe('run');
}

const RACES = [
	{ kind: 'tower', says: 'Kes ehitab torni enne valmis?', goal: '4' },
	{ kind: 'carrots', says: 'Kes korjab enne porgandid ära?', goal: '5' },
	{ kind: 'chest', says: 'Kes toob enne kulla koju?', goal: '2' },
	{ kind: 'boat', says: 'Kes toob enne kastid üle mere?', goal: '2' },
	{ kind: 'rally', says: 'Kes jõuab enne finišisse?', goal: '6' }
];

test('🏆 shows every race with its picture and stars, and a tap says what to do', async ({
	page
}) => {
	test.setTimeout(180_000);
	const errors = await open(page);
	await page.getByTestId('race-button').click();
	for (const { kind, says } of RACES) {
		const card = page.getByTestId(`race-${kind}`);
		await expect(card.locator('.goal')).toBeVisible({ timeout: 60_000 });
		await expect(card).toHaveAttribute('data-won', '0');
		if (kind !== 'tower') await card.click();
		// It waits for the line before it, and Kopp's takes 5.5 seconds.
		await expect(page.getByTestId('bubble')).toContainText(says, { timeout: 10_000 });
		expect(await step(page)).toBeNull(); // the first tap only says it
	}
	await page.screenshot({ path: 'test-results/race/card.png' });
	await page.setViewportSize({ width: 844, height: 390 });
	await page.screenshot({ path: 'test-results/race/card-phone.png' });
	expect(errors).toEqual([]);
});

for (const { kind, goal } of RACES)
	test(`${kind}: a child wins by tapping where the hand points, and the island is as it was`, async ({
		page
	}) => {
		test.setTimeout(900_000);
		const errors = await open(page);
		const before = await island(page);
		await start(page, kind);
		await page.screenshot({ path: `test-results/race/${kind}.png` });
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
		await expect(page.getByTestId('race-bar-0')).toHaveAttribute('data-done', goal);
		await page.screenshot({ path: `test-results/race/${kind}-won.png` });
		await expect.poll(() => step(page), { timeout: 120_000 }).toBeNull(); // the course goes by itself
		expect(await island(page)).toBe(before);
		await page.getByTestId('race-more').click(); // back to the card, with the star
		await expect(page.getByTestId(`race-${kind}`)).toHaveAttribute('data-won', '1');
		await page.getByTestId('challenge-close').click();
		await expect(page.getByTestId('build-button')).toBeVisible();
		expect(errors).toEqual([]);
	});

test('the garage: a car, its colour and a road, which the race then has, and 👻 once there is a best run', async ({
	page
}) => {
	test.setTimeout(600_000);
	const errors = await open(page);
	const before = await island(page);
	const garage = async () => {
		await page.getByTestId('race-button').click();
		const card = page.getByTestId('race-rally');
		await card.click();
		if (await page.getByTestId('garage').isHidden()) await card.click();
		await expect(page.getByTestId('garage')).toBeVisible();
	};
	await garage();
	await expect(page.getByTestId('car-fire')).toHaveAttribute('data-open', 'false');
	await page.getByTestId('car-fire').click(); // needs more stars
	await expect(page.getByTestId('bubble')).toContainText('veel tähti', { timeout: 10_000 });
	await page.getByTestId('car-truck').click();
	await page.getByTestId('car-color-9').click();
	await page.getByTestId('road-snow').click();
	await expect(page.getByTestId('garage-ghost')).toHaveCount(0);
	await page.screenshot({ path: 'test-results/race/garage.png' });
	await page.setViewportSize({ width: 844, height: 390 });
	for (const id of ['garage-start', 'garage-close', 'car-jam', 'road-desert'])
		await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
	await page.screenshot({ path: 'test-results/race/garage-phone.png' });
	await page.getByTestId('garage-start').click();
	const chosen = () =>
		page.evaluate(() => {
			const { road, cars } = window.robi.world.race!;
			return { road, car: cars[0] };
		});
	expect(await chosen()).toEqual({ road: 'snow', car: { kind: 'truck', color: 9 } });
	await expect.poll(() => step(page), { timeout: 120_000 }).toBe('run');
	await page.getByTestId('race-horn').click(); // all the animals hop
	await page.evaluate(() => {
		const { garage, race } = window.robi.world;
		garage.best = { snow: [[...Array(100).keys()].flatMap((i) => [40, 465 - i * 4]), [], []] };
		garage.car.kind = 'jam'; // chosen for the next race, not for this one
		race!.speed = 0;
	});
	await page.getByTestId('race-leave').click();
	await garage();
	const ghost = page.getByTestId('garage-ghost');
	await expect(ghost).toHaveAttribute('aria-pressed', 'false');
	await ghost.click();
	await expect(ghost).toHaveAttribute('aria-pressed', 'true');
	await page.getByTestId('garage-start').click();
	expect(await page.evaluate(() => window.robi.world.garage.ghost)).toBe(true);
	await expect.poll(() => step(page), { timeout: 120_000 }).toBe('run');
	await page.getByTestId('race-leave').click();
	expect(await island(page)).toBe(before);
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
