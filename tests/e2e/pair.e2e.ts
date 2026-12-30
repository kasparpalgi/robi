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

/** Every block and object of the island, the stars, and where the two stand. */
const island = (page: Page) =>
	page.evaluate(() => {
		const { blocks, objects, challenge, players } = window.robi.world;
		const sorted = [...objects.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
		let hash = 0;
		for (const b of blocks) hash = (hash * 31 + b) | 0;
		const two = ['p1', 'p1b'].map((id) => players.get(id)?.pos.map((v) => Math.round(v * 10)));
		return JSON.stringify([hash, sorted, challenge, two]);
	});
const step = (page: Page) => page.evaluate(() => window.robi.world.race?.step ?? null);
/** The two of them, with their race on the way. */
async function race(page: Page, kind: string) {
	await page.getByTestId('pair-button').click();
	await expect.poll(() => at(page, 'p1b'), { timeout: LATER }).toHaveLength(3);
	await page.waitForTimeout(1500);
	const before = await island(page);
	await page.getByTestId('race-button').click();
	await expect(page.getByTestId('against-mate')).toHaveClass(/on/);
	await page.screenshot({ path: 'test-results/pair/card.png' });
	const card = page.getByTestId(`race-${kind}`);
	if (await card.getByTestId('race-start').isHidden()) await card.click();
	await card.click();
	if (kind === 'rally') await page.getByTestId('garage-start').click();
	await expect.poll(() => step(page), { timeout: LATER }).toBe('run');
	return before;
}

for (const kind of ['tower', 'carrots', 'chest', 'boat', 'rally'])
	test(`${kind}: the grown-up runs with WASD and the child with a controller, then the other way round`, async ({
		page
	}) => {
		test.setTimeout(240_000);
		const errors = await open(page);
		const before = await race(page, kind);
		await expect(page.getByTestId('pair-help')).toHaveCount(0); // it does not cover the course
		let [child, adult] = [await at(page, 'p1'), await at(page, 'p1b')];
		await page.keyboard.down('KeyD');
		await moved(page, 'p1b', adult).toBeGreaterThan(0.5);
		await page.keyboard.up('KeyD');
		expect(far(await at(page, 'p1'), child)).toBeLessThan(0.1);
		await hold(page, 0, [-1, 0, 0, 0]);
		await moved(page, 'p1', child).toBeGreaterThan(0.5);
		await hold(page, 0, [0, 0, 0, 0]);
		expect(await seen(page)).toBe(true);
		await page.screenshot({ path: `test-results/pair/${kind}.png` });

		[child, adult] = [await at(page, 'p1'), await at(page, 'p1b')];
		await page.keyboard.down('ArrowRight');
		await hold(page, 1, [-1, 0, 0, 0]);
		await moved(page, 'p1', child).toBeGreaterThan(0.5);
		await moved(page, 'p1b', adult).toBeGreaterThan(0.5);
		await page.keyboard.up('ArrowRight');
		await hold(page, 1, [0, 0, 0, 0]);
		await page.getByTestId('race-leave').click();
		await expect.poll(() => island(page), { timeout: LATER }).toBe(before);
		expect(errors).toEqual([]);
	});

test('the rally: the grown-up drives to the finish while the child stands, both in the picture, and the stars stay', async ({
	page
}) => {
	test.setTimeout(400_000);
	const errors = await open(page);
	const before = await race(page, 'rally');
	let key = '';
	let shot = false;
	for (let i = 0; (await step(page)) === 'run'; i++) {
		expect(i).toBeLessThan(2000);
		// Of the six gates in a lap, three are on the way out and three on the way home.
		const gate = await page.evaluate(() => (window.robi.world.race?.sides[1].done ?? 0) % 6);
		const to = gate < 3 ? 'KeyW' : 'KeyS';
		if (to !== key) {
			if (key) await page.keyboard.up(key);
			await page.keyboard.down((key = to));
		}
		expect(await seen(page)).toBe(true);
		if (!shot && to === 'KeyS') {
			shot = true;
			await page.screenshot({ path: 'test-results/pair/rally-far.png' });
		}
		await page.waitForTimeout(100);
	}
	await page.keyboard.up(key);
	const color = await page.evaluate(() => window.robi.world.players.get('p1b')!.avatar.color);
	await expect(page.getByTestId('race-champion')).toHaveAttribute('data-color', String(color));
	await page.waitForTimeout(2500);
	await page.screenshot({ path: 'test-results/pair/rally-over.png' });
	await expect.poll(() => step(page), { timeout: LATER }).toBeNull();
	expect(await island(page)).toBe(before);
	expect(errors).toEqual([]);
});
