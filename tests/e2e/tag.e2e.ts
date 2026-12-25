import { expect, test, type Page } from '@playwright/test';

// Tag with jam (sim/tag/), as a child plays it alone: 🏆, its card, and taps only.

const shot = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/tag/${name}.png` });
const blocks = (page: Page) =>
	page.evaluate(() =>
		window.robi.world.blocks.reduce((sum, v, i) => (sum * 31 + v * (i + 1)) % 1_000_003, 0)
	);
async function open(page: Page, size: { width: number; height: number }) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.setViewportSize(size);
	await page.goto('/?test');
	await page.waitForFunction(() => window.robi?.view.thumbs.tag);
	return errors;
}
async function begin(page: Page) {
	await page.getByTestId('race-button').click();
	await expect(page.getByTestId('challenge-close')).toBeInViewport({ ratio: 1 });
	await page.getByTestId('tag-card').click();
	await expect(page.getByTestId('tag-start')).toBeVisible();
	await shot(page, `card-${page.viewportSize()!.width}`);
	await page.getByTestId('tag-card').click();
	await expect(page.getByTestId('tag')).toHaveAttribute('data-step', 'play', { timeout: 60_000 });
}

test('a child alone catches the robots with taps on them, and then runs away', async ({ page }) => {
	test.setTimeout(400_000);
	const errors = await open(page, { width: 1280, height: 800 });
	const was = await blocks(page);
	await begin(page);
	await shot(page, 'start');
	await expect(page.getByTestId('build-button')).toHaveCount(0);
	await expect(page.getByTestId('tag-p1')).toHaveAttribute('data-jam', 'true');

	// Taps where a clean robot is on the screen, again and again.
	let caught = false;
	const tap = async () => {
		const at = await page.evaluate(() => {
			const { world, view, renderer } = window.robi;
			if (world.tag?.step !== 'play' || view.tag?.runs) return null;
			const it = world.tag.mates.find((m) => !m.jam);
			const robot = world.robots.find((r) => r.id === it?.id);
			return robot ? renderer.screenAt(robot.pos) : null;
		});
		if (at) await page.mouse.click(...at);
		const jam = await page.evaluate(() => window.robi.world.tag?.mates.filter((m) => m.jam).length);
		if (jam === 2 && !caught) {
			caught = true;
			await page.waitForTimeout(300);
			await shot(page, 'caught');
		}
		return page.evaluate(() => window.robi.world.tag?.step);
	};
	await expect.poll(tap, { timeout: 200_000, intervals: [150] }).toBe('over');
	await page.waitForTimeout(500);
	await shot(page, 'over');
	expect(await page.evaluate(() => window.robi.world.challenge.tag.won)).toBe(1);

	// 🔁: the last clean robot is in jam now, and the child has no 🫐.
	const next = await page.evaluate(() => window.robi.world.tag!.next);
	await page.getByTestId('tag-again').click();
	await expect(page.getByTestId('tag')).toHaveAttribute('data-step', 'play', { timeout: 60_000 });
	await expect(page.getByTestId(`tag-${next}`)).toHaveAttribute('data-jam', 'true');
	await expect(page.getByTestId('tag-chase')).toHaveCount(0);
	const to = await page.evaluate(() => {
		const [x, y, z] = window.robi.world.tag!.at;
		return window.robi.renderer.screenAt([x + 3.5, y, z + 10.5]);
	});
	const from = await page.evaluate(() => window.robi.world.players.get('p1')!.pos[0]);
	await page.mouse.click(...to!);
	await expect
		.poll(() => page.evaluate(() => window.robi.world.players.get('p1')!.pos[0]))
		.not.toBe(from);
	await shot(page, 'runs');
	await page.getByTestId('tag-leave').click();
	await expect(page.getByTestId('tag')).toHaveCount(0);
	expect(await blocks(page)).toBe(was);
	await expect(page.getByTestId('build-button')).toBeVisible();
	expect(errors).toEqual([]);
});

test('on a phone everything fits', async ({ page }) => {
	test.setTimeout(200_000);
	const errors = await open(page, { width: 844, height: 390 });
	await begin(page);
	await page.getByTestId('tag-chase').click();
	await page.waitForTimeout(500);
	await shot(page, 'phone');
	for (const id of ['tag', 'tag-chase', 'tag-leave'])
		await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
	expect(errors).toEqual([]);
});
