import { expect, test, type Page } from '@playwright/test';

const placed = (page: Page) =>
	page.evaluate(() =>
		window.robi.world.blocks.reduce((n, b) => n + (b >= 1 && b <= 48 ? 1 : 0), 0)
	);
const undoSteps = (page: Page) => page.evaluate(() => window.robi.world.undo.length);

async function open(page: Page) {
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto('/?test&fps');
	await page.waitForFunction(() => window.robi?.world);
	await page.waitForTimeout(1500);
	return errors;
}

/** A point on the ground close to the avatar, where the first tap can build. */
const nearby = (page: Page) => {
	const { width, height } = page.viewportSize()!;
	return [width * 0.5, height * 0.62] as const;
};

/** Taps spots on the ground near the avatar, one after another. */
async function tapNearby(page: Page, spot: number) {
	const [x, y] = nearby(page);
	await page.mouse.click(x + (spot % 7) * 40 - 120, y + (Math.floor(spot / 7) % 4) * 25);
	await page.waitForTimeout(100);
}

test('a child builds with all 12 colours and 4 materials, erases, and undoes it all', async ({
	page
}) => {
	test.setTimeout(300_000); // software WebGL: every click waits for slow frames
	const errors = await open(page);
	await page.getByTestId('build-button').click();
	expect(await placed(page)).toBe(0);

	// The first tap on the ground picks a spot; later taps stack on what was built.
	let n = 0;
	let spot = 0;
	for (let m = 0; m < 4; m++) {
		await page.getByTestId(`material-${m}`).click();
		for (let c = 0; c < 12; c++) {
			await page.getByTestId(`swatch-${c}`).click();
			// Spots on the ground near the avatar; a tap that does not place (too far, or the
			// avatar is in the way) just moves on to the next spot.
			for (let tries = 0; (await placed(page)) === n; tries++) {
				expect(tries).toBeLessThan(30);
				await tapNearby(page, spot++);
			}
			n++;
		}
	}
	expect(await undoSteps(page)).toBe(48);
	await page.screenshot({ path: 'test-results/building-48.png' });

	await page.getByTestId('eraser').click();
	// Not every spot has a block on it, so the eraser tries them until it hits one.
	for (let tries = 0; (await placed(page)) === 48; tries++) {
		expect(tries).toBeLessThan(30);
		await tapNearby(page, spot++);
	}
	expect(await placed(page)).toBe(47);

	// ↶ walks back through the erase and every placed block, to the start of the session.
	for (let i = await undoSteps(page); i > 0; i--) await page.getByTestId('undo-button').click();
	await expect.poll(() => placed(page)).toBe(0);
	await page.screenshot({ path: 'test-results/building-undone.png' });
	expect(errors).toEqual([]);
});

test('a tap on the ground gets the child down from a tower of 6 blocks', async ({ page }) => {
	const errors = await open(page);
	const feet = () => page.evaluate(() => [...window.robi.world.players.get('p1')!.pos]);
	const [x, y, z] = (await feet()).map(Math.floor);
	await page.evaluate(
		([x, y, z]) => {
			for (let i = 0; i < 6; i++)
				window.robi.apply({ t: 'placeBlock', at: [x, y + i, z], block: 1 + i });
		},
		[x, y, z]
	);
	await expect.poll(async () => (await feet())[1]).toBe(y + 6);
	await page.waitForTimeout(1500); // the camera comes up too
	await page.screenshot({ path: 'test-results/tower-up.png' });

	const ground = [x - 3, y, z - 4]; // in view from up there
	const [px, py] = (await page.evaluate(
		([x, y, z]) => window.robi.renderer.screenAt([x + 0.5, y, z + 0.5]),
		ground
	))!;
	await page.mouse.click(px, py);
	await expect.poll(async () => (await feet()).map(Math.floor)).toEqual(ground);
	await page.screenshot({ path: 'test-results/tower-down.png' });
	expect(errors).toEqual([]);
});

test('the HUD buttons are big enough for small fingers', async ({ page }) => {
	await open(page);
	await page.getByTestId('build-button').click();
	for (const id of ['build-button', 'undo-button', 'swatch-0', 'material-0', 'eraser']) {
		const box = (await page.getByTestId(id).boundingBox())!;
		expect(box.width).toBeGreaterThanOrEqual(72);
		expect(box.height).toBeGreaterThanOrEqual(72);
	}
});

test('500 blocks do not slow the frame rate down', async ({ page }) => {
	await open(page);
	const fps = () =>
		page.evaluate(
			() =>
				new Promise<number>((done) => {
					let frames = 0;
					const start = performance.now();
					const tick = () => {
						frames++;
						if (performance.now() - start < 3000) requestAnimationFrame(tick);
						else done((frames * 1000) / (performance.now() - start));
					};
					requestAnimationFrame(tick);
				})
		);
	await fps(); // the first frames compile the shaders
	const before = await fps();
	await page.evaluate(() => {
		const { apply } = window.robi;
		for (let i = 0; i < 500; i++)
			apply({
				t: 'placeBlock',
				at: [10 + (i % 10), 8 + Math.floor(i / 100), 10 + (Math.floor(i / 10) % 10)],
				block: 1 + (i % 48)
			});
	});
	await fps(); // the new materials compile their shaders once
	const after = await fps();
	await page.screenshot({ path: 'test-results/fps-500.png' });
	expect(after).toBeGreaterThan(before * 0.7); // software WebGL is slow: compare, do not time
});
