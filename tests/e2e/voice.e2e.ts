import { expect, test, type Page } from '@playwright/test';

// Tapping a button says its name. The tests read the source of the page's one <audio> element.

test.use({ viewport: { width: 900, height: 600 } }); // fewer pixels for the software WebGL

async function open(page: Page) {
	const errors: string[] = [];
	page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
	page.on('pageerror', (err) => errors.push(err.message));
	await page.goto('/?test');
	await page.waitForFunction(() => window.robi?.world);
	return errors;
}
const said = (page: Page, id: string) =>
	expect(page.getByTestId('voice'), id).toHaveAttribute('src', `/voice/${id}.ogg`);

test('every category and object card says its Estonian name', async ({ page }) => {
	test.setTimeout(240_000);
	const errors = await open(page);
	const missing: string[] = [];
	page.on('response', (r) => r.url().includes('/voice/') && !r.ok() && missing.push(r.url()));
	await page.evaluate(() => window.robi.world.album.things.push('snowman')); // found (sim/voyage/), so its card opens too
	await page.getByTestId('catalog-button').click();
	await said(page, 'ui.catalog');
	const tabs = page.locator('[data-testid^="tab-"]');
	expect(await tabs.count()).toBe(6);
	let cards = 0;
	for (let t = 0; t < 6; t++) {
		await tabs.nth(t).click();
		const tab = (await tabs.nth(t).getAttribute('data-testid'))!.slice(4);
		await said(page, `categories.${tab.normalize('NFD').replace(/\p{M}/gu, '')}`);
		const ids = await page
			.locator('.card')
			.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid!.slice(5)));
		for (const id of ids) {
			await page.getByTestId(`card-${id}`).click(); // closes the catalogue
			await said(page, `obj.${id}`);
			await page.getByTestId('catalog-button').click();
			cards++;
		}
	}
	expect(cards).toBe(31);
	expect(missing).toEqual([]);
	expect(errors).toEqual([]);
});

test('the build bar and the ring of buttons say their names', async ({ page }) => {
	test.setTimeout(120_000);
	const errors = await open(page);
	await page.getByTestId('build-button').click();
	await said(page, 'ui.build');
	await page.getByTestId('swatch-3').click();
	await said(page, 'colors.3');
	await page.getByTestId('material-2').click();
	await said(page, 'materials.2');
	await page.getByTestId('eraser').click();
	await said(page, 'ui.erase');
	await page.getByTestId('undo-button').click();
	await said(page, 'ui.undo');
	await page.getByTestId('build-button').click();
	await page.evaluate(() => {
		window.robi.apply({
			t: 'placeObject',
			def: 'tree',
			at: [31, 3, 26],
			rot: 0,
			size: 'M',
			colors: []
		});
		window.robi.tapObject([...window.robi.world.objects.keys()].pop()!);
	});
	for (const b of ['rotate', 'copy', 'color', 'size', 'move', 'remove']) {
		await page.getByTestId(`ring-${b}`).click();
		await said(page, `ring.${b}`);
	}
	expect(errors).toEqual([]);
});

test('robot lines play one after the other, with a bubble', async ({ page }) => {
	test.setTimeout(60_000);
	const errors = await open(page);
	await page.getByTestId('build-button').click(); // sound is allowed after the first tap
	await page.evaluate(() => {
		window.robi.say('kopp.done1');
		window.robi.say('tilk.thirsty');
	});
	await expect(page.getByTestId('bubble')).toContainText('Valmis! Vaata!');
	await said(page, 'kopp.done1');
	await expect(page.getByTestId('bubble')).toContainText('Mu porganditel on janu.');
	await said(page, 'tilk.thirsty');
	await page.screenshot({ path: 'test-results/voice-bubble.png' });
	await expect(page.getByTestId('bubble')).toBeHidden({ timeout: 20_000 });
	// Both files really played.
	const el = page.getByTestId('voice');
	expect(await el.evaluate((a: HTMLAudioElement) => [a.error, a.ended])).toEqual([null, true]);
	expect(errors).toEqual([]);
});

test('/api/tts refuses a long line and an unknown voice', async ({ request }) => {
	const status = async (q: Record<string, string>) =>
		(await request.get(`/api/tts?${new URLSearchParams(q)}`)).status();
	expect(await status({ who: 'kopp', text: 'a'.repeat(141) })).toBe(400);
	expect(await status({ who: 'kopp', text: ' ' })).toBe(400);
	expect(await status({ who: 'constructor', text: 'Tere' })).toBe(400);
});
