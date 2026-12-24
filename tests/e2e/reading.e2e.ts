import { expect, test, type Page } from '@playwright/test';

// Learning to read: `reading` in the address of a test page turns it on, as the parent does at /vanem.

test.use({ viewport: { width: 1100, height: 700 } });

async function open(page: Page, address: string) {
	const missing: string[] = [];
	page.on('response', (r) => r.url().includes('/voice/') && !r.ok() && missing.push(r.url()));
	await page.goto(address);
	await page.waitForFunction(() => window.robi?.world);
	return missing;
}
const said = (page: Page, id: string) =>
	expect(page.getByTestId('voice'), id).toHaveAttribute('src', `/voice/${id}.ogg`);
const caseOf = (page: Page, id: string) =>
	page.getByTestId(id).evaluate((el) => getComputedStyle(el).textTransform);

test('a word under the mouse is spelled out, then read whole', async ({ page }) => {
	test.setTimeout(120_000);
	const missing = await open(page, '/?test&reading');
	await page.getByTestId('catalog-button').click(); // sound is allowed after the first tap
	expect(await caseOf(page, 'card-tree')).toBe('uppercase');
	// Every sound the page asks for, in order.
	await page.evaluate(() => {
		const heard: string[] = ((window as unknown as { heard: string[] }).heard = []);
		const voice = document.querySelector('audio#voice')!;
		new MutationObserver(() => heard.push(voice.getAttribute('src')!)).observe(voice, {
			attributeFilter: ['src']
		});
	});
	await page.getByTestId('card-tree').hover();
	const reader = page.getByTestId('reader');
	await expect(reader).toHaveText('Puu');
	await expect(reader.locator('.big')).toHaveCount(1); // one letter at a time
	await page.screenshot({ path: 'test-results/reading-letter.png' });
	await said(page, 'obj.tree');
	const heard = await page.evaluate(() => (window as unknown as { heard: string[] }).heard);
	const ids = ['letter.p', 'letter.u', 'letter.u', 'obj.tree'];
	expect(heard).toEqual(ids.map((id) => `/voice/${id}.ogg`));
	expect(missing).toEqual([]);
	// The mouse leaves: the word is gone. A tap does what it always does.
	await page.mouse.move(1000, 650);
	await expect(reader).toBeHidden();
	await page.getByTestId('card-tree').click();
	await expect(page.getByTestId('catalog')).toBeHidden();
	await expect(reader).toBeHidden();
});

test('a card reads its own word, also when a tap says the whole sentence', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page, '/?test&reading');
	await page.getByTestId('face-kopp').click();
	await page.getByTestId('job-build').click();
	await page.screenshot({ path: 'test-results/reading-builder.png' });
	await page.getByTestId('thing-tower').hover();
	await expect(page.getByTestId('reader')).toHaveText('Torn');
	await page.getByTestId('thing-tower').click();
	await said(page, 'sentences.kopp.tower');
});

test('without the switch nothing is spelled out', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page, '/?test');
	await page.getByTestId('catalog-button').click();
	expect(await caseOf(page, 'card-tree')).toBe('none');
	await page.getByTestId('card-tree').hover();
	await page.waitForTimeout(1000);
	await expect(page.getByTestId('reader')).toHaveCount(0);
});

const question = (page: Page) => page.evaluate(() => window.robi.view.letter);
const letterBlocks = (page: Page) =>
	page.evaluate(() =>
		[...window.robi.world.objects.values()]
			.filter((o) => o.defId === 'letter')
			.map((o) => String.fromCharCode(Number(o.state!.letter)))
	);

test('Kopp asks for a letter: the right one lands on the island, and a new island remembers it', async ({
	page
}) => {
	test.setTimeout(180_000);
	const world = () => `e2e-${Math.random().toString(36).slice(2, 10)}`;
	const missing = await open(page, `/?test&reading&world=${world()}`);
	await page.getByTestId('look-button').click(); // sound is allowed after the first tap
	expect(await page.evaluate(() => window.robi.askLetter())).toBe(true);
	await expect(page.getByTestId('bubble')).toContainText('Kus on see täht?');
	const { letter, options } = (await question(page))!;
	expect(options).toHaveLength(3);
	await said(page, `letter.${letter.toLowerCase()}`); // the first ones are A, I and U
	await page.screenshot({ path: 'test-results/reading-question.png' });
	const sent = page.waitForResponse((r) => r.url().includes('/api/learning?'));
	await page.getByTestId(`letter-${letter}`).click();
	expect((await sent).status()).toBe(204);
	await expect(page.getByTestId('letter-card')).toBeHidden();
	expect(await letterBlocks(page)).toEqual([letter]);
	await page.waitForTimeout(500);
	await page.screenshot({ path: 'test-results/reading-landed.png' });
	expect(missing).toEqual([]);

	await open(page, `/?test&reading&world=${world()}`);
	expect(await letterBlocks(page)).toEqual([]);
	expect(await page.evaluate((l) => window.robi.view.learning![l].box, letter)).toBe(1);
	expect(
		(await page.request.post('/api/learning', { data: { letter: '?', right: true } })).status()
	).toBe(400);
});

test('a wrong letter costs nothing, and ✖ closes the question', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page, '/?test&reading');
	const ask = () => page.evaluate(() => window.robi.askLetter());
	const objects = () => page.evaluate(() => window.robi.world.objects.size);
	const before = await objects();
	expect(await ask()).toBe(true);
	await page.getByTestId('letter-close').click();
	await expect(page.getByTestId('letter-card')).toBeHidden();
	expect(await page.evaluate(() => window.robi.view.learning)).toEqual({}); // not an answer
	await expect.poll(ask, { timeout: 15_000 }).toBe(true); // once Kopp has finished talking
	const { letter, options } = (await question(page))!;
	await page.getByTestId(`letter-${options.find((l) => l !== letter)}`).click();
	await expect(page.getByTestId(`letter-${letter}`)).toHaveClass(/\bit\b/); // the right one glows
	await said(page, `letter.${letter.toLowerCase()}`);
	await page.screenshot({ path: 'test-results/reading-wrong.png' });
	await expect(page.getByTestId('letter-card')).toBeHidden();
	expect(await objects()).toBe(before);
	// Opening a panel closes a question too.
	await expect.poll(ask, { timeout: 15_000 }).toBe(true);
	await page.getByTestId('catalog-button').click();
	await expect(page.getByTestId('letter-card')).toBeHidden();
});

test('without the switch no letter is asked', async ({ page }) => {
	await open(page, '/?test');
	expect(await page.evaluate(() => window.robi.askLetter())).toBe(false);
	await expect(page.getByTestId('letter-card')).toHaveCount(0);
});
