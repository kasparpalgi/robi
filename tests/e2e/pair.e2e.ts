import { expect, test, type Page } from '@playwright/test';

// Two at one computer (lib/pair.ts): the grown-up has WASD, the child the arrow keys, and each may have a controller.

const LATER = 60_000;
const at = (page: Page, id: string) =>
	page.evaluate((id) => [...(window.robi.world.players.get(id)?.pos ?? [])], id);
const far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const moved = (page: Page, id: string, from: number[]) =>
	expect.poll(async () => far(await at(page, id), from), { timeout: LATER });
/** Both in the picture? */
const seen = (page: Page) =>
	page.evaluate(() =>
		['p1', 'p1b'].every((id) => {
			const [x, y] = window.robi.renderer.screenAt(window.robi.world.players.get(id)!.pos) ?? [
				-1, -1
			];
			return x > 0 && y > 0 && x < innerWidth && y < innerHeight;
		})
	);

/** Controllers that the test holds: `pads[i]` is what the browser would say. */
async function open(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.addInitScript(() => {
		const pads: unknown[] = [];
		Object.assign(window, { pads });
		navigator.getGamepads = () => pads as Gamepad[];
	});
	await page.goto('/?test');
	await page.waitForFunction(() => window.robi?.view.thumbs.quest, null, { timeout: LATER });
	return errors;
}
const hold = (page: Page, i: number, axes: number[], down: number[] = []) =>
	page.evaluate(
		([i, axes, down]) => {
			const buttons = Array.from({ length: 17 }, (_, b) => ({ pressed: down.includes(b) }));
			(window as unknown as { pads: unknown[] }).pads[i] = {
				connected: true,
				mapping: 'standard',
				axes,
				buttons
			};
		},
		[i, axes, down] as const
	);

test('👥: WASD walks the grown-up and the arrow keys the child, both in one picture', async ({
	page
}) => {
	test.setTimeout(240_000);
	const errors = await open(page);
	await page.getByTestId('pair-button').click();
	await expect(page.getByTestId('pair-help')).toBeVisible();
	await expect.poll(() => at(page, 'p1b'), { timeout: LATER }).toHaveLength(3);
	await page.waitForTimeout(1500);
	await page.screenshot({ path: 'test-results/pair/begin.png' });

	const [child, adult] = [await at(page, 'p1'), await at(page, 'p1b')];
	await page.keyboard.down('KeyA');
	await moved(page, 'p1b', adult).toBeGreaterThan(2);
	expect(far(await at(page, 'p1'), child)).toBeLessThan(0.1); // the child has not moved
	await page.keyboard.down('ArrowRight');
	await moved(page, 'p1', child).toBeGreaterThan(3);
	await page.keyboard.up('KeyA');
	await page.keyboard.up('ArrowRight');
	await page.waitForTimeout(1000);
	expect(await seen(page)).toBe(true);
	await page.screenshot({ path: 'test-results/pair/apart.png' });

	await page.getByTestId('pair-button').click();
	await expect.poll(() => at(page, 'p1b'), { timeout: LATER }).toHaveLength(0);
	expect(errors).toEqual([]);
});

test('two controllers: A on the second one brings the second player', async ({ page }) => {
	test.setTimeout(240_000);
	const errors = await open(page);
	const child = await at(page, 'p1');
	await hold(page, 0, [0, -1, 0, 0]);
	await moved(page, 'p1', child).toBeGreaterThan(1);
	await hold(page, 0, [0, 0, 0, 0]);
	await hold(page, 1, [0, 0, 0, 0], [0]);
	await expect.poll(() => at(page, 'p1b'), { timeout: LATER }).toHaveLength(3);
	await hold(page, 1, [0, 0, 0, 0]);
	await page.waitForTimeout(500);
	const [still, adult] = [await at(page, 'p1'), await at(page, 'p1b')];
	await hold(page, 1, [1, 0, 0, 0]);
	await moved(page, 'p1b', adult).toBeGreaterThan(2);
	await hold(page, 1, [0, 0, 0, 0]);
	expect(far(await at(page, 'p1'), still)).toBeLessThan(0.1);
	expect(errors).toEqual([]);
});
