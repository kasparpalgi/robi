import { expect, test, type Page } from '@playwright/test';

/** How many distinct colours a sample of the canvas pixels holds (a blank canvas has 1). */
async function canvasColours(page: Page): Promise<number> {
	const png = (await page.locator('canvas').screenshot()).toString('base64');
	return page.evaluate(async (b64) => {
		const img = new Image();
		img.src = `data:image/png;base64,${b64}`;
		await img.decode();
		const ctx = new OffscreenCanvas(img.width, img.height).getContext('2d')!;
		ctx.drawImage(img, 0, 0);
		const data = ctx.getImageData(0, 0, img.width, img.height).data;
		const colours = new Set<number>();
		for (let i = 0; i < data.length; i += 4 * 31)
			colours.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
		return colours.size;
	}, png);
}

test('the island renders and the console stays clean', async ({ page }) => {
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));

	await page.goto('/');
	// A new world starts with the avatar picker (the first five minutes).
	await page.getByTestId('avatar-look-0').click();
	await expect(page.getByTestId('avatar-picker')).toHaveCount(0);
	await expect(page.locator('canvas')).toBeVisible();
	await expect.poll(() => canvasColours(page), { timeout: 20_000 }).toBeGreaterThan(50);
	await page.screenshot({ path: 'test-results/island.png' });

	expect(errors).toEqual([]);
});
