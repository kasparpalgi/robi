import { expect, test, type Page } from '@playwright/test';

// The picture catalogue, the objects' tap actions, the ring of buttons and the rides. Software WebGL
// is slow, so these tests wait for results instead of timing them.

const CATEGORIES = {
	loodus: ['tree', 'flower', 'bush', 'rock', 'mushroom'],
	talu: ['fence', 'carrots', 'coop', 'hay', 'well'],
	mänguväljak: ['slide', 'swing', 'trampoline', 'carousel', 'sandbox'],
	sõidukid: ['car', 'boat', 'balloon', 'rocket', 'train'],
	maja: ['door', 'window', 'stairs', 'lamp', 'bed'],
	lõbus: ['flag', 'pool']
};

async function open(page: Page) {
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto('/?test');
	await page.waitForFunction(() => window.robi?.world);
	await page.waitForFunction(() => Object.keys(window.robi.view.thumbs).length > 0); // the pictures are drawn
	await page.waitForTimeout(1000);
	return errors;
}

const count = (page: Page) => page.evaluate(() => window.robi.world.objects.size);
const deselect = (page: Page) => page.evaluate(() => window.robi.deselect());
const obj = (page: Page, id: string) =>
	page.evaluate((id) => {
		const o = window.robi.world.objects.get(id);
		return o && { ...o, state: o.state && { ...o.state } };
	}, id);

/** Picks an object in the catalogue with taps, then taps the ground until it is placed. Returns its id. */
async function place(page: Page, category: string, def: string, offset: number) {
	await page.getByTestId('catalog-button').click();
	await page.getByTestId(`tab-${category}`).click();
	await page.getByTestId(`card-${def}`).click();
	await expect(page.getByTestId('catalog')).toBeHidden();
	const before = await count(page);
	const { width, height } = page.viewportSize()!;
	for (let tries = 0; (await count(page)) === before; tries++) {
		expect(tries, `placing ${def}`).toBeLessThan(60);
		await deselect(page);
		const i = offset + tries;
		// Spots on the ground in front of the avatar and to both sides, not under the buttons on the right.
		await page.mouse.click(
			width * (0.12 + 0.09 * (i % 8)),
			height * (0.5 + 0.07 * (Math.floor(i / 8) % 6))
		);
		await page.waitForTimeout(150);
	}
	return page.evaluate(() => [...window.robi.world.objects.keys()].pop()!);
}

/**
 * Taps an object where it is on the screen, and waits until the world has seen the tap. When the
 * camera has swung away so that the object is not on the screen, it runs the same code without the picking.
 */
async function tap(page: Page, id: string) {
	await deselect(page);
	const seen = () => page.evaluate((id) => window.robi.tapped.includes(id), id);
	const { width, height } = page.viewportSize()!;
	for (let tries = 0; tries < 6 && !(await seen()); tries++) {
		const at = await page.evaluate((id) => window.robi.renderer.screenOf(id), id);
		if (!at || at[0] < 0 || at[0] > width - 100 || at[1] < 0 || at[1] > height) {
			// Off screen, because the camera swung round behind the avatar: do what the tap does.
			await page.evaluate((id) => window.robi.tapObject(id), id);
			await page
				.waitForFunction((id) => window.robi.tapped.includes(id), id, { timeout: 15_000 })
				.catch(() => {});
			continue;
		}
		// The middle, or where it is seen beside what is in front of it.
		const [x, y] = await page.evaluate(
			([id, x, y]) => {
				const spots = [0, -20, 20, -40, 40].flatMap((dx) =>
					[0, -20, 20].map((dy) => [x + dx, y + dy] as const)
				);
				return spots.find((at) => window.robi.renderer.pickObject(...at) === id) ?? [x, y];
			},
			[id, ...at] as const
		);
		await page.mouse.click(x, y);
		// A ride starts once the avatar has walked over, which takes a while.
		await page
			.waitForFunction((id) => window.robi.tapped.includes(id), id, { timeout: 15_000 })
			.catch(() => {});
		await deselect(page);
	}
	if (!(await seen()))
		console.log(
			JSON.stringify(
				await page.evaluate((id) => {
					const { world, view } = window.robi;
					return {
						obj: world.objects.get(id),
						player: world.players.get('p1')!,
						tool: view.tool,
						sel: view.selected
					};
				}, id)
			)
		);
	await expect.poll(seen, { timeout: 30_000, message: `tapping ${id}` }).toBe(true);
}

for (const [category, defs] of Object.entries(CATEGORIES)) {
	test(`${category}: every object is placed from the catalogue and does its tap action`, async ({
		page
	}) => {
		test.setTimeout(300_000);
		const errors = await open(page);
		const start = await count(page); // the island's trees
		const ids: Record<string, string> = {};
		let n = 0;
		for (const def of defs) ids[def] = await place(page, category, def, (n++ * 5) % 48);
		expect(await count(page)).toBe(start + defs.length);
		for (const def of defs) expect((await obj(page, ids[def]))?.defId).toBe(def);

		// Taps while placing may have toggled things already: look at what the taps below change.
		const before: Record<string, Record<string, number | boolean> | undefined> = {};
		for (const def of defs) before[def] = await obj(page, ids[def]).then((o) => o?.state);
		await page.evaluate(() => (window.robi.tapped.length = 0));
		for (const def of defs) await tap(page, ids[def]);
		await page.waitForTimeout(500);
		await page.screenshot({ path: `test-results/objects-${category}.png` });

		const state = (def: string) => obj(page, ids[def]).then((o) => o?.state);
		for (const def of ['flower', 'fence', 'coop', 'sandbox', 'door', 'window', 'lamp'])
			if (defs.includes(def)) {
				// The nap in the bed comes last, and lamps and windows go out in the morning.
				const morning = defs.includes('bed') && def !== 'door';
				expect(await state(def), def).toEqual({ on: !morning && !before[def]?.on });
			}
		if (defs.includes('carrots'))
			expect((await state('carrots'))?.stage).toBe(((before.carrots?.stage as number) ?? 0) + 1);
		if (defs.includes('bed'))
			expect(await page.evaluate(() => (window.robi.world.time / 500) % 24)).toBeCloseTo(8, 0);
		expect(errors).toEqual([]);
	});
}

test('move, turn, copy, recolour, resize and remove an object, and undo each', async ({ page }) => {
	test.setTimeout(240_000);
	const errors = await open(page);
	await page.evaluate(() =>
		window.robi.apply({
			t: 'placeObject',
			def: 'tree',
			at: [31, 3, 26],
			rot: 0,
			size: 'M',
			colors: []
		})
	);
	const id = await page.evaluate(() => [...window.robi.world.objects.keys()].pop()!);
	const total = await count(page);
	await tap(page, id);
	// The ring comes back after the helper's deselect: tap again and keep it.
	const at = await page.evaluate((id) => window.robi.renderer.screenOf(id)!, id);
	await page.mouse.click(at[0], at[1]);
	for (const b of ['move', 'rotate', 'copy', 'color', 'size', 'remove']) {
		const box = (await page.getByTestId(`ring-${b}`).boundingBox())!;
		expect(box.width, b).toBeGreaterThanOrEqual(72);
		expect(box.height, b).toBeGreaterThanOrEqual(72);
	}
	await page.screenshot({ path: 'test-results/objects-ring.png' });

	const undo = () => page.getByTestId('undo-button').click();
	const press = (b: string) => page.getByTestId(`ring-${b}`).click();
	const color = async () => (await obj(page, id))!.colors;

	await press('rotate');
	await expect.poll(async () => (await obj(page, id))!.rot).toBe(1);
	await undo();
	await expect.poll(async () => (await obj(page, id))!.rot).toBe(0);

	await press('color');
	await expect.poll(color).toEqual([5]); // the tree's green (4), one on
	await undo();
	await expect.poll(color).toEqual([]);

	await press('size');
	await expect.poll(async () => (await obj(page, id))!.size).toBe('L');
	await undo();
	await expect.poll(async () => (await obj(page, id))!.size).toBe('M');

	await press('copy');
	await expect.poll(() => count(page)).toBe(total + 1);
	await undo();
	await expect.poll(() => count(page)).toBe(total);

	await press('move');
	await expect(page.getByTestId('ring-move')).toHaveClass(/on/);
	const { width, height } = page.viewportSize()!;
	await page.mouse.click(width * 0.5, height * 0.62);
	await expect.poll(async () => (await obj(page, id))!.at).not.toEqual([31, 3, 26]);
	await undo();
	await expect.poll(async () => (await obj(page, id))!.at).toEqual([31, 3, 26]);

	await press('remove');
	await expect.poll(() => count(page)).toBe(total - 1);
	await undo();
	await expect.poll(() => count(page)).toBe(total);
	expect(errors).toEqual([]);
});

test('the avatar rides the slide, the swing and the trampoline, and climbs the stairs', async ({
	page
}) => {
	test.setTimeout(240_000);
	const errors = await open(page);
	// The avatar starts at (32.5, 3, 32.5) looking towards −z. Put the playground in front of it.
	const put = (def: string, at: number[], rot = 0) =>
		page.evaluate(
			([def, at, rot]) => {
				window.robi.apply({ t: 'placeObject', def, at, rot, size: 'M', colors: [] });
				return [...window.robi.world.objects.keys()].pop()!;
			},
			[def, at, rot] as const
		);
	const slide = await put('slide', [35, 3, 29], 2); // it slides towards −z
	const swing = await put('swing', [28, 3, 30]);
	const trampoline = await put('trampoline', [34, 3, 34]);
	await put('stairs', [31, 3, 27], 2);
	const ride = () => page.evaluate(() => window.robi.world.players.get('p1')!.ride?.kind ?? null);
	const feet = () => page.evaluate(() => window.robi.world.players.get('p1')!.pos);

	await tap(page, slide);
	await expect.poll(ride, { timeout: 30_000 }).toBe('slide');
	await page.screenshot({ path: 'test-results/ride-slide.png' });
	await expect.poll(ride, { timeout: 30_000 }).toBeNull();

	await tap(page, swing);
	await expect.poll(ride, { timeout: 30_000 }).toBe('swing');
	await page.waitForTimeout(600);
	await page.screenshot({ path: 'test-results/ride-swing.png' });
	await expect.poll(ride, { timeout: 60_000 }).toBeNull();

	await page.evaluate(() => (window.robi.tapped.length = 0));
	await tap(page, trampoline);
	await expect.poll(async () => (await feet())[1], { timeout: 30_000 }).toBeGreaterThan(6);
	await page.screenshot({ path: 'test-results/ride-trampoline.png' });
	await expect.poll(async () => (await feet())[1], { timeout: 30_000 }).toBeLessThan(6);

	// The stairs rise towards −z (turned half way round). Walk to their foot, then up with the keys' own command.
	await page.evaluate(() => window.robi.apply({ t: 'walkTo', at: [32, 3, 31] }));
	await expect.poll(async () => (await feet())[2], { timeout: 60_000 }).toBeLessThan(31.7);
	await expect
		.poll(() => page.evaluate(() => window.robi.world.players.get('p1')!.target))
		.toBeNull();
	await page.evaluate(
		() =>
			new Promise<void>((done) => {
				const t = setInterval(() => {
					const p = window.robi.world.players.get('p1')!.pos;
					const stop = p[2] < 27.6 || p[1] >= 5;
					window.robi.apply({ t: 'steer', x: 0, z: stop ? 0 : -1, jump: false });
					if (stop) (clearInterval(t), done());
				}, 50);
			})
	);
	await expect.poll(async () => (await feet())[1], { timeout: 30_000 }).toBeCloseTo(5, 5);
	await page.screenshot({ path: 'test-results/ride-stairs.png' });
	expect(errors).toEqual([]);
});
