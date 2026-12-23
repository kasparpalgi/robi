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
