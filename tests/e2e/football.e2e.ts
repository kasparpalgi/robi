import { expect, test, type Page } from '@playwright/test';

// Football (sim/match/), as a child plays it: 🏆, its card, taps on the ball, and ⚽.

const shot = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/football/${name}.png` });
const goals = (page: Page, side: number) =>
	page.evaluate((s) => window.robi.world.match?.goals[s] ?? 0, side);
/** The blocks and the objects of the island. */
const island = (page: Page) =>
	page.evaluate(() => {
		const { blocks, objects } = window.robi.world;
		const all = [...objects.values()].map((o) => JSON.stringify(o));
		return [blocks.reduce((sum, b, i) => (sum * 31 + b * (i + 1)) % 1_000_003, 0), all];
	});
async function open(page: Page, size: { width: number; height: number }) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.setViewportSize(size);
	await page.goto('/?test');
	await page.waitForFunction(() => window.robi?.view.thumbs.match);
	return errors;
}
async function begin(page: Page) {
	await page.getByTestId('race-button').click();
	await expect(page.getByTestId('challenge-close')).toBeInViewport({ ratio: 1 });
	await shot(page, `cards-${page.viewportSize()!.width}`);
	await page.getByTestId('match-card').click();
	await expect(page.getByTestId('match-start')).toBeVisible();
	await shot(page, `card-${page.viewportSize()!.width}`);
	await page.getByTestId('match-card').click();
	await expect(page.getByTestId('match')).toHaveAttribute('data-step', 'play', { timeout: 60_000 });
}

test('a child alone scores with taps on the ball only, and the island is as it was', async ({
	page
}) => {
	test.setTimeout(400_000);
	const errors = await open(page, { width: 1280, height: 800 });
	const was = await island(page);
	await begin(page);
	await shot(page, 'start');
	await expect(page.getByTestId('build-button')).toHaveCount(0);

	// Taps where the ball is on the screen, again and again.
	const tap = async () => {
		const at = await page.evaluate(() => {
			const { match } = window.robi.world;
			return match?.step === 'play' && !window.robi.view.match?.runs
				? window.robi.renderer.screenAt(match.ball.pos)
				: null;
		});
		if (at) await page.mouse.click(...at);
		return goals(page, 0);
	};
	await expect.poll(tap, { timeout: 200_000, intervals: [150] }).toBeGreaterThan(0);
	await shot(page, 'goal');
	await expect(page.getByTestId('match-goals-0')).toHaveAttribute('data-goals', /[1-3]/);

	// The last goal, so that software WebGL does not take all day.
	await page.evaluate(() => {
		const { match } = window.robi.world;
		if (match!.step !== 'over') match!.goals = [2, 1];
	});
	const press = async () => {
		await page
			.getByTestId('match-kick')
			.click({ timeout: 1000 })
			.catch(() => {});
		return page.evaluate(() => window.robi.world.match?.step);
	};
	await expect.poll(press, { timeout: 150_000, intervals: [200] }).toBe('over');
	await page.waitForTimeout(700);
	await shot(page, 'over');
	await expect(page.getByTestId('match')).toHaveCount(0, { timeout: 60_000 });
	expect(await island(page)).toEqual(was);
	await expect(page.getByTestId('build-button')).toBeVisible();
	expect(errors).toEqual([]);
});

test('on a phone everything fits, and ✖ brings the island back', async ({ page }) => {
	test.setTimeout(200_000);
	const errors = await open(page, { width: 844, height: 390 });
	const was = await island(page);
	await begin(page);
	await page.getByTestId('match-kick').click();
	await page.waitForTimeout(1000);
	await shot(page, 'phone');
	for (const id of ['match', 'match-kick', 'match-leave'])
		await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
	await page.getByTestId('match-leave').click();
	await expect(page.getByTestId('match')).toHaveCount(0);
	expect(await island(page)).toEqual(was);
	expect(errors).toEqual([]);
});
