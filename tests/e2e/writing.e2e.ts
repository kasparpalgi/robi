import { expect, test, type Page } from '@playwright/test';

// Writing: it begins once the child knows every letter, so these tests say that it does.

test.use({ viewport: { width: 1100, height: 700 } });

const ABC = [...'ABDEGHIJKLMNOPRSTUVÕÄÖÜ'];
/** Every letter right so many times: 2 opens the writing, 4 the real keyboard. */
async function open(page: Page, times: number, address = '/?test&reading') {
	const missing: string[] = [];
	page.on('response', (r) => r.url().includes('/voice/') && !r.ok() && missing.push(r.url()));
	await page.goto(address);
	await page.waitForFunction(() => window.robi?.world);
	await page.evaluate(
		([letters, right]) => {
			const known = { box: 2, due: '9999-01-01', seen: right, right };
			window.robi.view.learning = Object.fromEntries(letters.map((l) => [l, { ...known }]));
		},
		[ABC, times] as const
	);
	return missing;
}
const word = (page: Page) => page.getByTestId('writing-word');
const kopps = (page: Page) =>
	page.evaluate(() => window.robi.world.robots.find((r) => r.id === 'kopp')!.queue[0]?.args);

for (const text of ['TORN', 'TRON'])
	test(`${text} on the screen keyboard, ✔, and Kopp builds a tower`, async ({ page }) => {
		test.setTimeout(120_000);
		const missing = await open(page, 2);
		await page.getByTestId('write-button').click();
		await page.keyboard.press('K'); // the real keyboard comes later
		await expect(word(page)).toHaveText('');
		for (const letter of text) await page.getByTestId(`key-${letter}`).click();
		await expect(word(page)).toHaveText(text);
		await page.screenshot({ path: `test-results/writing-${text}.png` });
		await page.getByTestId('writing-ok').click();
		await expect(page.getByTestId('writing-card')).toBeHidden();
		await expect(page.getByTestId('sentence')).toHaveText('Kopp ehitab torni.');
		await page.getByTestId('builder-ok').click();
		await page.getByTestId('preview-ok').click();
		await expect.poll(() => kopps(page)).toMatchObject({ blueprint: 'tower' });
		await expect
			.poll(() => page.evaluate(() => window.robi.world.undo.length), { timeout: 60_000 })
			.toBeGreaterThan(0); // the first blocks stand
		expect(missing).toEqual([]);
	});

test('the keys write and nobody walks, until ✖', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page, 4);
	const state = () =>
		page.evaluate(() => {
			const { world, renderer } = window.robi;
			return [...world.players.get('p1')!.pos, ...renderer.camera.forward()]
				.map((n) => n.toFixed(2))
				.join();
		});
	const hold = async (key: string) => {
		await page.keyboard.down(key);
		await page.waitForTimeout(500);
		await page.keyboard.up(key);
		await page.waitForTimeout(300);
	};
	await page.getByTestId('write-button').click();
	await page.waitForTimeout(500);
	const before = await state();
	for (const key of ['ArrowUp', 'ArrowLeft', 'Space', 'w', 'a', 's', 'd']) await hold(key);
	expect(await state()).toBe(before);
	await expect(word(page)).toHaveText('ASD'); // there is no W on the island
	for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace');
	await page.keyboard.type('kivi');
	await expect(word(page)).toHaveText('KIVI');
	await page.getByTestId('writing-close').click();
	await expect(page.getByTestId('writing-card')).toBeHidden();
	await hold('ArrowUp');
	const walked = await state();
	expect(walked).not.toBe(before);
	await hold('a');
	expect(await state()).not.toBe(walked);
	// Esc closes it too, and Enter is ✔: a stone lands.
	await page.getByTestId('write-button').click();
	await page.keyboard.press('Escape');
	await expect(page.getByTestId('writing-card')).toBeHidden();
	await page.getByTestId('write-button').click();
	const rocks = () =>
		page.evaluate(
			() => [...window.robi.world.objects.values()].filter((o) => o.defId === 'rock').length
		);
	const had = await rocks();
	await page.keyboard.type('kivi');
	await page.keyboard.press('Enter');
	await expect.poll(rocks).toBe(had + 1);
});

test('Kopp asks for a missing letter and then for the whole word, by tapping only', async ({
	browser
}) => {
	test.setTimeout(120_000);
	const phone = await browser.newContext({
		viewport: { width: 844, height: 390 },
		hasTouch: true,
		isMobile: true
	});
	const page = await phone.newPage();
	const missing = await open(page, 2);
	await page.getByTestId('catalog-button').tap(); // sound is allowed after the first tap
	await page.getByTestId('catalog-button').tap();
	const writing = () => page.evaluate(() => window.robi.view.writing);
	const ask = () => page.evaluate(() => window.robi.askLetter());

	expect(await ask()).toBe(true);
	const { word: asked, slots, keys } = (await writing())!;
	expect(slots.filter((l) => !l)).toHaveLength(1);
	expect(keys).toHaveLength(6);
	const letter = asked![slots.indexOf('')];
	const wrong = keys.find((l) => l !== letter)!;
	const right = page.getByTestId(`key-${letter}`);
	await page.getByTestId(`key-${wrong}`).tap();
	await expect(right).not.toHaveClass(/\bit\b/);
	await page.getByTestId(`key-${wrong}`).tap();
	await expect(right).toHaveClass(/\bit\b/); // after two wrong ones it glows
	await page.screenshot({ path: 'test-results/writing-missing.png' });
	await right.tap();
	await expect(page.getByTestId('writing-card')).toBeHidden({ timeout: 15_000 });

	// The word was right once: next time all of it is asked.
	await page.evaluate(() => {
		window.robi.view.learning!.TORN = { box: 1, due: '2020-01-01', seen: 1, right: 1 };
		for (const id of ['builder-close', 'stop-placing'])
			document.querySelector<HTMLElement>(`[data-testid="${id}"]`)?.click();
	});
	await expect
		.poll(async () => (await ask()) && (await writing())?.word, { timeout: 30_000 })
		.toBe('TORN');
	await expect(page.getByTestId('voice')).toHaveAttribute('src', '/voice/things.tower.ogg');
	await page.screenshot({ path: 'test-results/writing-whole.png' });
	for (const l of 'TORN') await page.getByTestId(`key-${l}`).tap();
	await expect(page.getByTestId('sentence')).toHaveText('Kopp ehitab torni.', { timeout: 15_000 });
	expect(missing).toEqual([]);
	await phone.close();
});

test('there is no ⌨️ before the child knows the letters, nor without the switch', async ({
	page
}) => {
	await open(page, 1);
	await expect(page.getByTestId('idea-button')).toBeVisible();
	await expect(page.getByTestId('write-button')).toHaveCount(0);
	await open(page, 4, '/?test');
	await expect(page.getByTestId('idea-button')).toBeVisible();
	await expect(page.getByTestId('write-button')).toHaveCount(0);
});
