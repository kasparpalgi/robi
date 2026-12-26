import { expect, test, type Page } from '@playwright/test';

// By ship to the second island (sim/voyage/), as a child does it alone: 🏆, its card, and taps only.

const LATER = 90_000;
const shot = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/voyage/${name}.png` });
const blocks = (page: Page) =>
	page.evaluate(() =>
		window.robi.world.blocks.reduce((sum, v, i) => (sum * 31 + v * (i + 1)) % 1_000_003, 0)
	);
async function open(page: Page, size: { width: number; height: number }) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.setViewportSize(size);
	await page.goto('/?test');
	await page.waitForFunction(() => window.robi?.view.thumbs.voyage);
	return errors;
}
async function sail(page: Page) {
	await page.getByTestId('race-button').click();
	await expect(page.getByTestId('challenge-close')).toBeInViewport({ ratio: 1 });
	await page.getByTestId('voyage-card').click();
	await expect(page.getByTestId('voyage-start')).toBeVisible();
	await shot(page, `card-${page.viewportSize()!.width}`);
	await page.getByTestId('voyage-card').click();
	await expect(page.getByTestId('voyage')).toHaveAttribute('data-step', 'out', { timeout: LATER });
	await page.waitForFunction(() => (window.robi.world.voyage?.wait ?? 0) > 60, null, {
		timeout: LATER
	});
	await shot(page, `sails-${page.viewportSize()!.width}`);
	await expect(page.getByTestId('voyage')).toHaveAttribute('data-step', 'here', { timeout: LATER });
}
/** The child follows Piilu, or taps the place itself (a tap there is a walk with the world's own way round things). */
async function find(page: Page, place: string, at: number[]) {
	await page.evaluate((at) => window.robi.apply({ t: 'walkTo', at }), at);
	await expect(page.getByTestId(`secret-${place}`)).toHaveAttribute('data-found', 'true', {
		timeout: LATER
	});
	await page.waitForTimeout(700);
	await shot(page, place);
}

test('there, three secret places, and home again as it was', async ({ page }) => {
	test.setTimeout(500_000);
	const errors = await open(page, { width: 1280, height: 800 });
	const was = await blocks(page);
	await sail(page);
	await page.waitForTimeout(1500);
	await shot(page, 'here');
	for (const id of ['race-button', 'stop-button', 'face-kopp'])
		await expect(page.getByTestId(id)).toHaveCount(0);

	// A tap on the snow walks there.
	const from = await page.evaluate(() => window.robi.world.players.get('p1')!.pos[2]);
	const to = await page.evaluate(() => window.robi.renderer.screenAt([32.5, 3, 49.5]));
	await page.mouse.click(...to!);
	await expect
		.poll(() => page.evaluate(() => window.robi.world.players.get('p1')!.pos[2]), {
			timeout: LATER
		})
		.toBeLessThan(from - 2);

	await find(page, 'bridge', [45, 3, 37]);
	await find(page, 'tree', [14, 3, 36]);
	await find(page, 'fall', [32, 3, 13]);
	await expect(page.getByTestId('voyage-leave')).toHaveClass(/calls/);
	await page.getByTestId('voyage-leave').click();
	await page.waitForTimeout(1200);
	await shot(page, 'back');
	await expect(page.getByTestId('voyage')).toHaveCount(0, { timeout: LATER });
	expect(await blocks(page)).toBe(was);

	// The snowman is among the things now.
	expect(await page.evaluate(() => window.robi.view.locked)).not.toContain('snowman');
	await page.getByTestId('catalog-button').click();
	await page.getByTestId('tab-lõbus').click();
	await expect(page.getByTestId('card-snowman')).not.toHaveClass(/locked/);
	await shot(page, 'snowman');
	expect(errors).toEqual([]);
});

test('what the child builds there is there the next time, and 🛷 goes down the mountain', async ({
	page
}) => {
	test.setTimeout(500_000);
	const errors = await open(page, { width: 1280, height: 800 });
	const was = await blocks(page);
	await sail(page);
	await page.evaluate(() => window.robi.apply({ t: 'walkTo', at: [22, 3, 49] }));
	const pos = () => page.evaluate(() => window.robi.world.players.get('p1')!.pos);
	await expect.poll(async () => Math.floor((await pos())[0]), { timeout: LATER }).toBe(22);
	await page.waitForTimeout(3000);

	/** Taps the top of the ground at x, z. */
	const tap = async (x: number, z: number) => {
		const to = await page.evaluate(([x, z]) => window.robi.renderer.screenAt([x + 0.5, 3, z + 0.5]), [x, z]); // prettier-ignore
		await page.mouse.click(...to!);
	};
	const at = (x: number, z: number) =>
		page.evaluate(([x, z]) => window.robi.world.blocks[x + 64 * (z + 64 * 3)], [x, z]);
	await page.getByTestId('build-button').click();
	await shot(page, 'build');
	await tap(21, 46);
	await expect.poll(() => at(21, 46)).toBeGreaterThan(0);
	await tap(23, 46);
	await expect.poll(() => at(23, 46)).toBeGreaterThan(0);
	await page.getByTestId('undo-button').click();
	await expect.poll(() => at(23, 46)).toBe(0);
	await page.getByTestId('catalog-button').click();
	await shot(page, 'catalog');
	await page.getByTestId('tab-loodus').click();
	await page.getByTestId('card-flower').click();
	await tap(24, 46);
	const flowers = () =>
		page.evaluate(
			() => [...window.robi.world.objects.values()].filter((o) => o.defId === 'flower').length
		);
	await expect.poll(flowers).toBe(1);
	await page.getByTestId('stop-placing').click();
	await shot(page, 'built');

	await page.getByTestId('voyage-sled').click();
	const ride = (t: number) =>
		page.waitForFunction((t) => (window.robi.world.players.get('p1')!.ride?.t ?? -1) >= t, t, {
			timeout: LATER,
			polling: 'raf'
		});
	for (const t of [12, 45, 70, 100, 125]) {
		await ride(t);
		await shot(page, `sled-${t}`);
	}
	await expect.poll(async () => (await pos())[2], { timeout: LATER }).toBeCloseTo(48.5, 1);

	await page.getByTestId('voyage-leave').click();
	await expect(page.getByTestId('voyage')).toHaveCount(0, { timeout: LATER });
	expect(await blocks(page)).toBe(was);
	await sail(page);
	expect(await at(21, 46)).toBeGreaterThan(0);
	expect(await flowers()).toBe(1);
	expect(errors).toEqual([]);
});

test('on a phone everything fits, and a tap on the ship sails home', async ({ page }) => {
	test.setTimeout(300_000);
	const errors = await open(page, { width: 844, height: 390 });
	await sail(page);
	await page.waitForTimeout(1500);
	await shot(page, 'phone');
	for (const id of ['voyage', 'voyage-leave', 'voyage-sled', 'build-button', 'undo-button'])
		await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
	await page.evaluate(() => window.robi.apply({ t: 'walkTo', at: [38, 3, 54] }));
	await page.waitForTimeout(2500);
	// The camera turns after the walk, and the first point found is on the ship's edge: a click has to wait until it rests.
	const way = () =>
		page.evaluate(() => window.robi.renderer.camera.forward().map((v) => Math.round(v * 100)));
	await expect(async () => {
		const was = await way();
		await page.waitForTimeout(500);
		expect(await way()).toEqual(was);
	}).toPass({ timeout: LATER });
	const ship = await page.evaluate(() => {
		const { renderer } = window.robi;
		for (let x = 10; x < innerWidth; x += 12)
			for (let y = 60; y < innerHeight; y += 12)
				if (
					renderer.pickObject(x, y) === 'ship' &&
					document.elementFromPoint(x, y)?.tagName === 'CANVAS'
				)
					return [x, y]; // not under a button
		return null;
	});
	expect(ship).not.toBeNull();
	await page.mouse.click(ship![0], ship![1]);
	await expect(page.getByTestId('voyage')).toHaveAttribute('data-step', 'back', { timeout: LATER });
	await expect(page.getByTestId('voyage')).toHaveCount(0, { timeout: LATER });
	expect(errors).toEqual([]);
});
