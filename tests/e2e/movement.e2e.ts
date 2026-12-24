import { expect, test, type Page } from '@playwright/test';

const pos = (page: Page) => page.evaluate(() => [...window.robi.world.players.get('p1')!.pos]);
const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

async function open(page: Page, query = '?test&fps') {
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto(`/${query}`);
	await page.waitForFunction(() => window.robi?.world);
	await page.waitForTimeout(1500); // the first frames: the avatar lands and the camera settles
	return errors;
}

/** Waits until the avatar is `blocks` away from `from` (software WebGL is slow, so no fixed waits). */
const walked = (page: Page, from: number[], blocks: number) =>
	page.waitForFunction(
		([f, n]) => {
			const p = window.robi.world.players.get('p1')!.pos;
			return Math.hypot(p[0] - f[0], p[2] - f[2]) >= n;
		},
		[from, blocks] as const,
		{ timeout: 30_000 }
	);

test('a tap on the ground walks the avatar there', async ({ page }) => {
	const errors = await open(page);
	const { width, height } = page.viewportSize()!;
	const [x, y] = [width * 0.55, height * 0.7];
	const cell = await page.evaluate(([cx, cy]) => window.robi.renderer.pick(cx, cy), [x, y]);
	expect(cell).not.toBeNull();
	const start = await pos(page);

	await page.mouse.click(x, y);
	await page.waitForFunction(() => window.robi.world.players.get('p1')!.target !== null);
	await page.screenshot({ path: 'test-results/tap-walking.png' });
	await page.waitForFunction(() => window.robi.world.players.get('p1')!.target === null, null, {
		timeout: 60_000
	});

	const end = await pos(page);
	expect(distance(start, end)).toBeGreaterThan(0.9);
	expect(distance(end, [cell![0] + 0.5, 0, cell![2] + 0.5])).toBeLessThan(0.6);
	await page.screenshot({ path: 'test-results/tap-arrived.png' });
	expect(errors).toEqual([]);
});

test('arrow keys walk the way the camera looks, WASD turns the camera, and Space jumps', async ({
	page
}) => {
	await open(page);
	const forward = await page.evaluate(() => window.robi.renderer.camera.forward());
	const start = await pos(page);

	await page.keyboard.down('ArrowUp');
	await walked(page, start, 3);
	await page.keyboard.up('ArrowUp');
	const end = await pos(page);
	const along = (end[0] - start[0]) * forward[0] + (end[2] - start[2]) * forward[1];
	const across = (end[0] - start[0]) * forward[1] - (end[2] - start[2]) * forward[0];
	expect(along).toBeGreaterThan(2.5);
	expect(Math.abs(across)).toBeLessThan(0.5);

	await page.keyboard.down('ArrowRight');
	await walked(page, end, 2);
	await page.keyboard.up('ArrowRight');
	const right = await pos(page);
	// → is to the right of where the camera looks: forward turned a quarter clockwise.
	const sideways = (right[0] - end[0]) * -forward[1] + (right[2] - end[2]) * forward[0];
	expect(sideways).toBeGreaterThan(1.5);

	await page.keyboard.down('KeyD');
	await page.waitForFunction(
		([x, z]) => {
			const f = window.robi.renderer.camera.forward();
			return f[0] * -z + f[1] * x > 0.5; // it looks to the right of where it looked
		},
		forward,
		{ timeout: 30_000 }
	);
	await page.keyboard.up('KeyD');

	await page.waitForTimeout(1500); // let it settle on the ground
	const ground = (await pos(page))[1];
	await page.keyboard.down('Space');
	await page.waitForFunction((g) => window.robi.world.players.get('p1')!.pos[1] > g + 0.3, ground, {
		timeout: 30_000,
		polling: 'raf'
	});
	await page.keyboard.up('Space');
});

test('the mouse taps, however much it slips, and turns the camera only while 👀 is on', async ({
	page
}) => {
	await open(page);
	const look = () => page.evaluate(() => window.robi.renderer.camera.forward());
	const target = () => page.evaluate(() => window.robi.world.players.get('p1')!.target);
	const { width, height } = page.viewportSize()!;
	const drag = async () => {
		await page.mouse.move(width * 0.55, height * 0.7);
		await page.mouse.down();
		await page.mouse.move(width * 0.55 + 200, height * 0.7 + 20, { steps: 8 });
		const seen = await look(); // before the tap: the camera follows an avatar that walks
		await page.mouse.up();
		return seen;
	};
	const before = await look();
	await page.getByTestId('look-button').click();
	const turned = await drag();
	expect(Math.hypot(turned[0] - before[0], turned[1] - before[1])).toBeGreaterThan(0.5);
	expect(await target()).toBeNull(); // a drag is not a tap: nobody walked
	await page.waitForTimeout(5000);
	const later = await look();
	expect(Math.hypot(later[0] - turned[0], later[1] - turned[1])).toBeLessThan(0.05); // it stays there

	await page.getByTestId('look-button').click();
	const after = await drag();
	expect(await target()).not.toBeNull(); // a tap where the press began
	expect(Math.hypot(after[0] - turned[0], after[1] - turned[1])).toBeLessThan(0.05);
});

test('the touch joystick walks the avatar, and the jump button is there', async ({ browser }) => {
	const context = await browser.newContext({
		viewport: { width: 844, height: 390 },
		hasTouch: true,
		isMobile: true
	});
	const page = await context.newPage();
	const errors = await open(page, '?test&fps');
	const stick = page.getByTestId('joystick');
	await expect(stick).toBeVisible();
	await expect(page.getByTestId('jump')).toBeVisible();
	const box = (await stick.boundingBox())!;
	expect(box.width).toBeGreaterThanOrEqual(120);

	const forward = await page.evaluate(() => window.robi.renderer.camera.forward());
	const start = await pos(page);
	const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
	await page.mouse.move(cx, cy);
	await page.mouse.down();
	await page.mouse.move(cx, cy - 45, { steps: 4 });
	await walked(page, start, 2.5);
	await page.screenshot({ path: 'test-results/touch-joystick.png' });
	await page.mouse.up();
	const end = await pos(page);
	const along = (end[0] - start[0]) * forward[0] + (end[2] - start[2]) * forward[1];
	expect(along).toBeGreaterThan(2);
	expect(errors).toEqual([]);
	await context.close();
});

test('the joystick stays hidden without a touch screen', async ({ page }) => {
	await open(page);
	await expect(page.getByTestId('joystick')).toHaveCount(0);
});

test('?fps shows the frame rate', async ({ page }) => {
	await open(page);
	await expect(page.getByTestId('fps')).toHaveText(/^[1-9]\d* fps$/);
	await page.screenshot({ path: 'test-results/fps.png' });
});
