import { expect, test, type Page } from '@playwright/test';
import { order } from './order.ts';

// The command builder: [robot] + [job] + [thing], the see-through build, ✋, ↶ and 💡. Taps only.

async function open(page: Page) {
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto('/?test');
	await page.waitForFunction(() => Object.keys(window.robi?.view.thumbs ?? {}).length > 0);
	await page.waitForTimeout(500);
	return errors;
}
const shot = (page: Page, name: string) =>
	page.screenshot({ path: `test-results/builder-${name}.png` });
const placing = (page: Page) =>
	page.evaluate(() => {
		const p = window.robi.view.placing;
		return p && { ...p, cell: [...p.cell], params: { ...p.params } };
	});
const blocks = (page: Page) =>
	page.evaluate(() => window.robi.world.blocks.filter((b) => b >= 1 && b <= 48).length);
const busy = (page: Page) =>
	page.evaluate(() => window.robi.world.robots.filter((r) => r.queue.length).map((r) => r.id));
const said = (page: Page, id: string) =>
	expect(page.getByTestId('voice')).toHaveAttribute('src', `/voice/${id}.ogg`);

test('with taps only, Kopp builds a treehouse at a chosen spot', async ({ page }) => {
	test.setTimeout(600_000);
	const errors = await open(page);
	await page.getByTestId('face-kopp').click();
	await said(page, 'robots.kopp');
	await expect(page.getByTestId('job-plant')).toHaveCount(0);
	await shot(page, '1-job');
	await page.getByTestId('job-build').click();
	await said(page, 'jobs.build');
	await shot(page, '2-thing');
	await page.getByTestId('thing-treehouse').click();
	await said(page, 'sentences.kopp.treehouse');
	await expect(page.getByTestId('sentence')).toHaveText('Kopp ehitab puumaja.');
	await shot(page, '3-sentence');
	await page.getByTestId('builder-ok').click();
	const first = (await placing(page))!;
	expect(first).toMatchObject({ thing: 'treehouse', rot: 0, ok: true });
	await page.waitForTimeout(1200); // the camera moves over
	await shot(page, '4-preview');

	// A tap on the ground moves it, 🔄 turns it, and ✔ builds it right there.
	const { width, height } = page.viewportSize()!;
	await page.mouse.click(width * 0.3, height * 0.75);
	await expect.poll(async () => (await placing(page))!.cell).not.toEqual(first.cell);
	await page.getByTestId('preview-turn').click();
	const spot = (await placing(page))!;
	expect(spot).toMatchObject({ rot: 1, ok: true });
	await page.waitForTimeout(1200);
	await shot(page, '5-moved');
	expect(await blocks(page)).toBe(0); // nothing is built before ✔
	await page.getByTestId('preview-ok').click();
	expect(await placing(page)).toBeNull();
	const job = await page.evaluate(() => window.robi.world.robots[0].queue[0]);
	expect(job).toMatchObject({ cap: 'build', args: { blueprint: 'treehouse', rot: 1 } });
	await expect.poll(() => busy(page), { timeout: 300_000 }).toEqual([]);
	const trunk = await page.evaluate(([x, y, z]) => {
		const { blocks } = window.robi.world;
		const near = [-3, -2, -1, 0, 1, 2, 3];
		return near.some((dx) => near.some((dz) => blocks[x + dx + 64 * (z + dz + 64 * y)] === 2));
	}, spot.cell);
	expect(trunk).toBe(true);
	expect(await blocks(page)).toBeGreaterThan(100);
	await shot(page, '6-built');
	expect(errors).toEqual([]);
});

test('a build that does not fit is red and does not start, and ✖ goes back to the world', async ({
	page
}) => {
	const errors = await open(page);
	await order(page, 'kopp', 'build', 'house');
	await page.waitForTimeout(1200);
	// On top of the avatar's own trees: a wall of blocks where the house is.
	const { cell } = (await placing(page))!;
	await page.evaluate(([x, y, z]) => {
		for (const dx of [-3, 2])
			for (const dz of [-3, 2])
				window.robi.apply({ t: 'placeBlock', at: [x + dx, y, z + dz], block: 5 });
	}, cell);
	await page.getByTestId('preview-turn').click();
	await expect.poll(async () => (await placing(page))!.ok).toBe(false);
	await shot(page, 'red');
	await page.getByTestId('preview-ok').click();
	await expect(page.getByTestId('preview-ok')).toBeVisible(); // still choosing
	expect(await busy(page)).toEqual([]);
	await page.getByTestId('preview-cancel').click();
	await expect(page.getByTestId('preview-ok')).toHaveCount(0);
	await expect(page.getByTestId('face-kopp')).toBeVisible();
	expect(errors).toEqual([]);
});

test('✋ stops a running build, and ↶ removes it in one step', async ({ page }) => {
	test.setTimeout(300_000);
	const errors = await open(page);
	await order(page, 'kopp', 'build', 'tower');
	await page.getByTestId('preview-ok').click();
	await expect.poll(() => blocks(page), { timeout: 120_000 }).toBeGreaterThan(15);
	await page.getByTestId('stop-button').click();
	expect(await busy(page)).toEqual([]);
	const half = await blocks(page);
	await page.waitForTimeout(1000);
	expect(await blocks(page)).toBe(half);
	await page.getByTestId('undo-button').click();
	await expect.poll(() => blocks(page)).toBe(0);
	expect(errors).toEqual([]);
});

test('🤝 finishes a build that ✋ left half done, with Tilk building beside Kopp', async ({
	page
}) => {
	test.setTimeout(300_000);
	const errors = await open(page);
	await page.getByTestId('face-tilk').click();
	await expect(page.getByTestId('job-come')).toBeVisible();
	await expect(page.getByTestId('job-help')).toHaveCount(0); // nothing to help with yet
	await page.getByTestId('builder-close').click();
	await order(page, 'kopp', 'build', 'house');
	await page.getByTestId('preview-ok').click();
	await expect.poll(() => blocks(page), { timeout: 120_000 }).toBeGreaterThan(5);
	await page.getByTestId('stop-button').click();
	const half = await blocks(page);

	await page.getByTestId('face-tilk').click();
	await page.getByTestId('job-help').click();
	await said(page, 'sentences.tilk.help');
	await expect(page.getByTestId('sentence')).toHaveText('Tilk tuleb appi.');
	await shot(page, 'help');
	await page.getByTestId('builder-ok').click();
	await expect.poll(() => blocks(page), { timeout: 120_000 }).toBeGreaterThan(half);
	const working = await page.evaluate(() =>
		window.robi.world.robots.filter((r) => r.activity === 'working').map((r) => r.id)
	);
	expect(working).toEqual(['kopp', 'tilk']); // side by side
	await shot(page, 'helping');
	await expect.poll(() => busy(page), { timeout: 200_000 }).toEqual([]);
	expect(await blocks(page)).toBeGreaterThan(100);
	await page.getByTestId('undo-button').click(); // still one build
	await expect.poll(() => blocks(page)).toBe(0);
	expect(errors).toEqual([]);
});

test('💡 shows 3 ideas that fit the world, and one tap starts the command', async ({ page }) => {
	const errors = await open(page);
	await page.evaluate(() =>
		window.robi.apply({
			t: 'placeObject',
			def: 'coop',
			at: [30, 3, 22],
			rot: 0,
			size: 'M',
			colors: []
		})
	);
	await page.getByTestId('idea-button').click();
	const cards = page.locator('[data-testid^="idea-"]:not([data-testid="idea-button"])');
	await expect(cards).toHaveCount(3);
	await shot(page, 'ideas');
	await page.getByTestId('idea-fenceForChickens').click(); // the chickens have no fence yet
	await said(page, 'ideas.fenceForChickens');
	await expect(page.getByTestId('sentence')).toHaveText('Kopp ehitab aia.');
	await page.getByTestId('builder-ok').click();
	expect(await placing(page)).toMatchObject({ thing: 'fenceRing', cell: [30, 3, 22], ok: true });
	await page.waitForTimeout(1200);
	await shot(page, 'fence');
	await page.getByTestId('preview-cancel').click();

	// The bridge reaches over the whole lake, and the camera goes there.
	await page.getByTestId('idea-button').click();
	await page.getByTestId('idea-bridgeOverLake').click();
	await page.getByTestId('builder-ok').click();
	expect(await placing(page)).toMatchObject({ thing: 'bridge', params: { length: 17 }, ok: true });
	await page.waitForTimeout(1500);
	await shot(page, 'bridge');
	await page.getByTestId('preview-cancel').click();

	// Something for the child to place goes into the hand.
	await page.getByTestId('idea-button').click();
	const ids = await cards.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid));
	expect(ids).toContain('idea-plantCarrots');
	await page.getByTestId('idea-plantCarrots').click();
	expect(await page.evaluate(() => window.robi.view.defId)).toBe('carrots');
	expect(errors).toEqual([]);
});

test('a tap on a robot in the world opens the builder, and the small jobs start at once', async ({
	page
}) => {
	const errors = await open(page);
	const at = await page.evaluate(() => {
		// Where Kopp is on the screen: found by asking the renderer, as a tap does.
		for (let y = 200; y < innerHeight; y += 10)
			for (let x = 10; x < innerWidth - 110; x += 10)
				if (window.robi.renderer.pickRobot(x, y) === 'kopp') return [x + 5, y + 5];
		return null;
	});
	expect(at).not.toBeNull();
	await page.mouse.click(at![0], at![1]);
	await expect(page.getByTestId('job-build')).toBeVisible();
	await page.getByTestId('job-come').click();
	await expect(page.getByTestId('sentence')).toHaveText('Kopp tuleb siia.');
	await page.getByTestId('word-robot').click(); // changed my mind: another robot
	await page.getByTestId('robot-tilk').click();
	await page.getByTestId('job-plant').click();
	await page.getByTestId('thing-tree').click();
	const trees = () =>
		page.evaluate(
			() => [...window.robi.world.objects.values()].filter((o) => o.defId === 'tree').length
		);
	const before = await trees();
	await page.getByTestId('builder-ok').click();
	await expect.poll(trees, { timeout: 60_000 }).toBe(before + 1);
	expect(errors).toEqual([]);
});
